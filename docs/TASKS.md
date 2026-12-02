# VYBE: Task backlog

Status: `todo` · `doing` · `done`

| ID    | Task                                                                    | Status |
| ----- | ----------------------------------------------------------------------- | ------ |
| T-001 | Monorepo skeleton: pnpm + Turbo, api/web/shared/ui, health, logging, CI | done   |

## T-001: Monorepo skeleton (done)

- pnpm workspaces + Turborepo; strict TS base config; ESLint (flat) + Prettier; `.editorconfig`.
- `apps/api`: NestJS 11, `/api/v1` URI versioning, Prisma (empty schema), Redis (ioredis),
  zod-validated env config (fail-fast), JSON logs via pino with `x-request-id` propagation,
  shared error shape (`ApiError`), global `ValidationPipe`, `/health/live` + `/health/ready`
  (DB + Redis, 503 when either is down). Empty `src/modules/` and `src/adapters/`.
- `apps/web`: Next.js 15 App Router, RTL, self-hosted Vazirmatn, Tailwind preset bound to the
  design tokens, dark default via `data-theme`, placeholder home page, `/health/live` + `/health/ready`.
- `packages/shared`: API constants, `ApiError` zod schema, health types.
- `packages/ui/tokens`: CSS variable tokens (dark + light, AA-checked) + Tailwind preset.
- `docker-compose.yml` for local Postgres 16 + Redis 7.
- CI: format check, lint, typecheck, unit tests, build; E2E job is a placeholder.

Follow-ups not in scope (need their own tasks): flags module, identity/OTP, Sentry,
Docker image build + tagging, PWA service worker, admin app, real E2E core-loop test.
