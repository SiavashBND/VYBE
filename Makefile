COMPOSE_DEV = docker compose -f infra/compose/docker-compose.dev.yml

.PHONY: up down setup dev seed reset test e2e

## Boot local infra, apply migrations and seed demo data.
up:
	$(COMPOSE_DEV) up -d --wait postgres redis minio
	$(COMPOSE_DEV) up minio-init
	pnpm --filter api prisma migrate deploy
	pnpm --filter api seed

down:
	$(COMPOSE_DEV) down

## First-time setup: install deps, copy env, boot infra.
setup:
	pnpm install
	test -f .env || cp .env.example .env
	$(MAKE) up

dev:
	pnpm dev

seed:
	pnpm --filter api seed

reset:
	pnpm --filter api prisma migrate reset --force

test:
	pnpm lint && pnpm typecheck && pnpm test

e2e:
	pnpm --filter e2e test
