# VYBE: Build progress (BUILD_SPEC Part 9)

Legend: [x] done and verified · [~] done, not fully verifiable in the build sandbox

### Stage A — Foundation

- [x] **A1** Monorepo & tooling — pnpm + Turbo, api/web/shared/ui, ESLint, Prettier, strict TS, Husky + commitlint.
- [x] **A2** Local infra — `infra/compose/docker-compose.dev.yml` (Postgres, Redis, MinIO), `.env.example`, `Makefile` (`make setup`), dev SMS inbox (`GET /api/v1/dev/sms`, shown on the login screen in dev).
- [~] **A3** CI — lint, typecheck, unit + integration tests, build, E2E on an ephemeral stack, images tagged `version-sha`. Dockerfiles not built locally (sandbox has no network in `docker build`); first build happens in CI.
- [x] **A4** Platform — health (ready = DB + Redis, 503 when down), zod env config (fails fast; refuses dev secrets/providers in prod), JSON logs with request id, global error filter, Sentry (5xx only), Redis-backed rate limiter.
- [x] **A5** Adapters — SMS (console/Kavenegar), storage (local/S3), maps (fake/Neshan), push (console/Web Push), payment (stub); tests per adapter incl. env switching.
- [x] **A6** Feature flags — `FeatureFlag` + admin API + `/flags` + `@RequireFlag` guard + `useFlag`; % rollout, city, tier. Toggling works without deploy (integration + E2E tests).
- [x] **A7** Design system — tokens (dark/light, AA-checked), Tailwind preset, Vazirmatn, Button/Card/Chip/Sheet/Tabs/Skeleton/Toast/EmptyState, Jalali utils, `/dev/ui` gallery in both themes.

### Stage B — Data & identity

- [x] **B1** Prisma schema (Part 4 + additions in DECISIONS D-008) + idempotent seed (`pnpm --filter api seed`, demo: `seed:demo`).
- [x] **B2** Auth — OTP request/verify, JWT access + rotating refresh (httpOnly cookie, reuse detection), roles. Tests: rate limit, wrong code, expiry, rotation, logout.
- [x] **B3** Login + onboarding UI (≤ 3 skippable steps).
- [x] **B4** Profile — `/me`, interests, visibility, `/profile`.

### Stage C — Supply side

- [x] **C1** Businesses API (slug, hours, links, status, qrToken).
- [x] **C2** Media — signed uploads, WebP variants (320/768/1440), blurhash, gallery limit by entitlement.
- [x] **C3** Services & events — CRUD, events PENDING until admin approves (edits re-queue).
- [x] **C4** Business panel — stats, profile/hours editor, services, events, photos, QR PNG + printable PDF.

### Stage D — Discovery

- [x] **D1** Admin essentials — approvals, categories, cities, home sections (+ flags, plans, campaigns, reports, users, stamps).
- [x] **D2** Discovery API — home, search (trigram), filters, near-me, `now` quick filter (max 7), campaign injection. Property test proves featured never reorders organic.
- [x] **D3** Analytics — views/clicks/saves/check-ins/share via BullMQ.
- [x] **D4** Discovery UI — home (skeleton → content), explore, place, event; tracked buttons. (LCP on throttled 4G not measured yet.)

### Stage E — Planner

- [x] **E1** Saved items — guest local save + sync on login, sign-up nudge after first save.
- [x] **E2** Planner API + reminders — BullMQ delayed jobs → in-app + web push. Test: reminder fires at set time; moved reminder doesn't fire early.
- [x] **E3** Planner UI — Jalali week view (Sat–Fri), add-to-plan sheet.

### Stage F — Passport

- [x] **F1** Check-in — `/checkin/:qrToken`, 4h cooldown; `/c/[qrToken]` stamp animation + haptic.
- [x] **F2** Entries — CRUD, photo, rating only when verified.
- [x] **F3** Stamps engine — rules from DB, queue job, earned/locked progress, notification.
- [x] **F4** Share card — server-rendered PNG (story + square), RTL, brand style.
- [x] **F5** Passport UI — stamp album, stats, timeline, public profile highlights.
      Core loop works end to end (E2E `core-loop.spec.ts`).

### Stage G — Monetization groundwork

- [x] **G1** Subscriptions & entitlements — `entitlement()/hasEntitlement()`, admin manual activation, Founding Partner (3 months Business Plus), hourly expiry job.
- [x] **G2** Business stats by entitlement (basic totals vs detailed daily). Test: editing an entitlement changes what a business sees.

### Stage H — Launch readiness

- [x] **H1** Reports & moderation — report button + admin queue.
- [x] **H2** PWA — manifest, icons, offline page, SW activates on next open, web push handler.
- [x] **H3** E2E — Playwright: core loop, business onboarding + admin approval, live flag toggle.
- [~] **H4** Deploy — blue-green script (Traefik), compose for infra/colors, deploy workflow (staging auto, prod manual), backups + PITR, runbook. Not rehearsed (no staging server yet).
- [~] **H5** Perf & security — indexes (incl. trigram), 30s Redis cache for home, security headers, rate limits, no PII in logs. Load test (p95 < 200ms) and LCP measurement still to do.

### Open decisions (Part 10) — placeholders in seed until decided

Plan prices · launch city/neighborhoods (seeded: Tehran + 8 areas) · SMS/storage accounts · final brand · domain.
