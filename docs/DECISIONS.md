# VYBE: Decision log

## D-001: Pinned framework majors (2026-12-02)

NestJS 11, Next.js 15, Prisma 6, Tailwind 3, ESLint 9, Jest 29. Chosen for stability and
known APIs; upgrading majors (for example Prisma 7, Next 16, Tailwind 4) is a separate task.

## D-002: Health endpoints are unversioned and unprefixed

`/health/live` and `/health/ready` sit outside `/api/v1` so infra probes never change across
API versions. `live` never checks dependencies; `ready` checks DB + Redis with a 2s timeout
each and returns 503 if either fails.

## D-003: Web readiness has no dependency checks

`apps/web` owns no DB or Redis connection, so `/health/ready` reports ready once the server
serves. Revisit if the web server starts depending on the API at render time.

## D-004: Package names

Apps are named `api` and `web` so `pnpm --filter api ...` works as written in CLAUDE.md.
Libraries use the `@vybe/` scope. `@vybe/shared` is built to CommonJS (`dist/`) so the
NestJS runtime can consume it.

## D-005: Design tokens as RGB channels

Tokens in `packages/ui/tokens/tokens.css` are stored as `R G B` channels so Tailwind opacity
modifiers work. In light mode, text on the accent gradient is navy (white fails AA on coral),
and success green is `#0B7A55` (≥ 4.5:1 on light backgrounds).

## D-006: Error response shape

Every API error is `{ error: { statusCode, code, message, details?, requestId? } }`
(`apiErrorSchema` in `@vybe/shared`).

## D-007: API dev runner is the Nest CLI (tsc), not tsx/esbuild

esbuild-based runners (tsx) drop `emitDecoratorMetadata`, which breaks Nest's dependency injection.
`pnpm --filter api dev` uses `nest start --watch` and loads the root `.env` via Node's
`--env-file-if-exists`. Production/CI never read `.env` files; config is env vars only.
