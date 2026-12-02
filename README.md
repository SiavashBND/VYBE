# VYBE — Make Life Happen

Lifestyle & experience platform for Iran (Persian, RTL). Discover → Plan → Experience → Remember.
Spec: [`docs/BUILD_SPEC.md`](docs/BUILD_SPEC.md) · Rules: [`CLAUDE.md`](CLAUDE.md) · Progress: [`docs/TASKS.md`](docs/TASKS.md) · Ops: [`docs/RUNBOOK.md`](docs/RUNBOOK.md)

```bash
make setup   # deps, .env, Postgres/Redis/MinIO, migrations, seed
pnpm --filter api seed:demo   # optional demo data (flags on, fictional places)
pnpm dev     # API http://localhost:4000 · web http://localhost:3000
```

| Path              | What                                                                  |
| ----------------- | --------------------------------------------------------------------- |
| `apps/api`        | NestJS modular monolith (Prisma, BullMQ)                              |
| `apps/web`        | Next.js PWA: user app, `/biz` business panel, `/admin`, `/dev/ui`     |
| `apps/e2e`        | Playwright E2E (core loop, business onboarding, flags)                |
| `packages/shared` | Types, flags, entitlements, phone utils                               |
| `packages/ui`     | Design tokens, components, Jalali utils                               |
| `infra/`          | Dockerfiles, compose (dev / prod blue-green), deploy + backup scripts |

Checks: `pnpm lint && pnpm typecheck && pnpm test` (API tests need Postgres + Redis; see CI).
