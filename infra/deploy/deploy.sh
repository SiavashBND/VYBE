#!/usr/bin/env bash
# Zero-downtime blue-green deploy of an image tag (version-sha). Rollback = deploy the previous tag.
# Usage: ./deploy/deploy.sh 0.4.0-abc1234
set -euo pipefail
TAG="${1:?usage: deploy.sh <tag>}"
cd "$(dirname "$0")/.."
export OWNER="${OWNER:-vybe}"
DOMAIN="${DOMAIN:?set DOMAIN}"
STATE=/opt/vybe/active-color
ACTIVE="$(cat "$STATE" 2>/dev/null || echo green)"
NEXT=$([ "$ACTIVE" = blue ] && echo green || echo blue)
echo "active=$ACTIVE → deploying $TAG as $NEXT"

docker compose -f compose/docker-compose.infra.yml up -d

# 1) Migrations (expand-only in this release; the previous release keeps working on the new schema).
docker run --rm --network vybe --env-file /opt/vybe/api.env "ghcr.io/$OWNER/vybe-api:$TAG" \
  node node_modules/prisma/build/index.js migrate deploy --schema prisma/schema.prisma

# 2) Start the new color next to the old one.
COLOR=$NEXT TAG=$TAG docker compose -f compose/docker-compose.prod.yml up -d --wait

# 3) Smoke check through the internal network before switching traffic.
for svc in "api:4000" "web:3000"; do
  docker run --rm --network vybe curlimages/curl:8.11.1 -fsS "http://vybe-$NEXT-${svc%%:*}-1:${svc##*:}/health/ready" >/dev/null
done

# 4) Atomically switch routers to the new color.
cat > /opt/vybe/traefik/active.yml.tmp <<YAML
http:
  routers:
    api:
      rule: Host(\`$DOMAIN\`) && (PathPrefix(\`/api\`) || PathPrefix(\`/media\`))
      service: api-$NEXT@docker
      entryPoints: [websecure]
      tls: { certResolver: le }
    web:
      rule: Host(\`$DOMAIN\`)
      service: web-$NEXT@docker
      entryPoints: [websecure]
      tls: { certResolver: le }
YAML
mv /opt/vybe/traefik/active.yml.tmp /opt/vybe/traefik/active.yml
echo "$NEXT" > "$STATE"
echo "$TAG" >> /opt/vybe/deploy-history

# 5) Drain, then stop the old color (kept for instant rollback until next deploy).
sleep 30
COLOR=$ACTIVE TAG=unused docker compose -f compose/docker-compose.prod.yml stop || true
echo "deployed $TAG ($NEXT)"
