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

## D-008: Schema additions beyond BUILD_SPEC Part 4 (2026-12-02)

- Relations (FKs) for `Business.category/city/area`, `Event.category/city/area`, `PassportEntry.business/event/category/checkIn`, `CheckIn.business`, `Subscription.plan`, `Campaign.business`, `RefreshToken.user`.
- `PushSubscription` and `Notification` tables (needed for "web push + in-app notification").
- `OtpCode.usedAt` (single-use codes), `RefreshToken.family/createdAt` (rotation reuse detection).
- `Business.coverBlurhash`, `Media.variants`, `FeatureFlag.description`.
- `pg_trgm` extension + GIN trigram indexes on business name/description and event title (Persian has no Postgres stemmer).

## D-009: Module boundaries in practice

Writes go only through the owning module's service. Read paths may `include` related catalog rows
(category/area names) for display. The public place/event endpoints live in `discovery` (as the
spec lists them) to avoid a businesses↔passport cycle; `/users/:username` lives in `passport`.

## D-010: Error shape

Kept D-006 `{ error: { statusCode, code, message, details?, requestId? } }` rather than the spec's
flat `{ code, message, details? }` — same fields, namespaced. Domain errors carry codes like
`INVALID_CODE`, `CHECKIN_COOLDOWN`, `RATING_REQUIRES_CHECKIN`, `FEATURE_DISABLED`.

## D-011: OTP limits

Spec: 1/min and 5/hour per phone. Also per IP (5/min, 20/hour) against enumeration. Limits are
configurable (`OTP_PHONE_PER_MIN/HOUR`) only to let the E2E stack log in repeatedly; config refuses
looser limits in production.

## D-012: Flags and the demo seed

Every user-facing feature is behind a flag (`packages/shared/src/flags.ts`), seeded OFF. `seed:demo`
(staging/demo only, refused in production) turns them all on at 100%.

## D-013: Placeholders for open decisions

Seeded launch city Tehran with 8 areas; plan prices null (free placeholders); Founding Partner =
3 months Business Plus; Business Free/Plus/VIP featured slots 0/1/3, gallery 6/30/100, analytics
basic/detailed/detailed. All editable in admin without deploy.

## D-014: Covers without photos

No stock photos: when a business has no uploaded photo, the UI shows a calm gradient placeholder with
the category icon. Real photos come from business uploads.

## D-015: Web talks to the API same-origin

Next.js rewrites `/api/*` and `/media/*` to the API so the httpOnly refresh cookie
(`path=/api/v1/auth`) works without CORS. Access tokens live in memory only.
