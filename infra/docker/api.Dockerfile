# VYBE API image. Tag with version + git SHA (never `latest`):
#   docker build -f infra/docker/api.Dockerfile --build-arg APP_VERSION=1.2.0 --build-arg GIT_SHA=$(git rev-parse --short HEAD) \
#     -t ghcr.io/<org>/vybe-api:1.2.0-<sha> .
FROM node:22.20-bookworm-slim AS build
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable && apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json turbo.json tsconfig.base.json ./
COPY packages ./packages
COPY apps/api ./apps/api
RUN pnpm install --frozen-lockfile --filter api... --filter @vybe/shared
RUN pnpm --filter @vybe/shared build && pnpm --filter api build
RUN pnpm --filter api deploy --prod --legacy /out && cp -r apps/api/dist apps/api/prisma /out/ \
  && cd /out && npx prisma generate --schema prisma/schema.prisma

FROM node:22.20-bookworm-slim
ARG APP_VERSION=dev
ARG GIT_SHA=unknown
RUN apt-get update && apt-get install -y --no-install-recommends openssl fonts-dejavu-core tini \
  && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production APP_VERSION=${APP_VERSION}+${GIT_SHA}
LABEL org.opencontainers.image.version=${APP_VERSION} org.opencontainers.image.revision=${GIT_SHA}
WORKDIR /app
COPY --from=build --chown=node:node /out ./
USER node
EXPOSE 4000
HEALTHCHECK --interval=10s --timeout=3s --retries=3 CMD node -e "fetch('http://localhost:4000/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["/usr/bin/tini", "--"]
# Migrations run as a separate one-off step (expand → contract): `node node_modules/prisma/build/index.js migrate deploy`
CMD ["node", "dist/main.js"]
