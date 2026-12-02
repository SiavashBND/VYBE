# VYBE runbook

## Local

```bash
make setup        # install, .env, compose up, migrate, seed (base + demo via `pnpm --filter api seed:demo`)
pnpm dev          # api :4000, web :3000
```

Dev login: any 09xx number; the code is shown on the login screen (dev SMS inbox).
Demo accounts: admin `09120000000`, business owner `09121111111`.

## Deploy (staging auto, production manual)

1. Merge to `main` → CI builds `ghcr.io/<owner>/vybe-{api,web}:<version>-<sha>` and deploys to staging.
2. Promote: Actions → Deploy → `environment=production`, `tag=<tested tag>`.
3. `infra/deploy/deploy.sh <tag>`: migrate (expand-only) → start new color → health check → switch
   Traefik routers atomically → stop old color after 30s drain.

## Rollback

Deploy the previous tag (`tail /opt/vybe/deploy-history`). The schema stays compatible because
migrations are expand → contract (a column is dropped only a release after code stops using it).

## Backups

- Daily `pg_dump` (`infra/backup/pg-backup.sh`, cron 03:00 UTC), weekly base backup, WAL archived
  continuously → point-in-time recovery. Copies shipped off-site.
- Monthly restore test: restore latest dump into a scratch DB, run `pnpm --filter api test` against it.

## Alerts

Sentry (5xx + web errors), Traefik Prometheus metrics → Grafana: alert on 5xx rate > 1% (5 min) and
discovery p95 > 200ms. `/health/ready` failing on either color blocks the traffic switch.

## Feature flags

`/admin/flags`: toggle, % rollout, cities, tiers. Changes apply within ~5s, no deploy.
