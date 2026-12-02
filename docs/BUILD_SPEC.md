# VYBE — Full Build Specification

> Single source of truth for building VYBE end to end.
> Read together with `CLAUDE.md` (rules & conventions). If this file and CLAUDE.md conflict, CLAUDE.md wins.
> Work through **Part 9 (Build Plan)** in order, one task per session. Don't start a task until the previous one's acceptance criteria pass.

---

## Part 1 — Product in one page

**VYBE — A Better Way to Live. Slogan: Make Life Happen.**
A two-sided lifestyle & experience platform for Iran (Persian, RTL).

- **Users** go through one loop: **Discover → Plan → Experience → Remember**.
- **Businesses** (cafés, restaurants, gyms, salons, studios, event organizers, tour agencies) get a free profile page and can pay for more visibility, campaigns and analytics.
- **VYBE never holds money.** Bookings/tickets go through the business's own link or phone. Revenue = subscriptions only.

### Core loop (the MVP is done when this works end to end)

```
sign up → find an activity → save it → add to my calendar → go (QR check-in) → log the experience (stamp in Passport)
```

### North-star metric

**Experiences logged per week** (verified by QR check-in).

### Categories

All 7 exist in the DB; only 3 are enabled at launch (via admin):

| slug             | Persian label       | enabled at launch |
| ---------------- | ------------------- | ----------------- |
| food-dining      | غذا و کافه          | ✅                |
| events-social    | رویداد و دورهمی     | ✅                |
| sports-lifestyle | ورزش و سبک زندگی    | ✅                |
| music-live       | موسیقی و اجرای زنده | ❌                |
| art-culture      | هنر و فرهنگ         | ❌                |
| travel-adventure | سفر و ماجراجویی     | ❌                |
| beauty-selfcare  | زیبایی و مراقبت     | ❌                |

---

## Part 2 — Scope

### In MVP

1. Auth: phone + SMS OTP
2. User profile, interests, city
3. Discovery: home, categories, search, filters, "الان چی کار کنم؟" quick filter
4. Business pages, services, events
5. Planner: saved items, personal calendar (Jalali), reminders
6. Experience Passport: log experience, photo, note, QR check-in, stamps, shareable card
7. Business panel: profile, services, events, booking links, QR code, basic stats
8. Admin panel: users, businesses, approvals, categories, cities, home content, reports, subscriptions, feature flags
9. Subscriptions + entitlements (activated manually by admin in MVP — no payment gateway yet)
10. Analytics events (views, contact/booking clicks, saves, check-ins)

### NOT in MVP (do not build)

Social feed, in-app chat, wallet, payouts/settlement, complex recommendation engine, concierge, integrated booking/payment, loyalty/points system, native mobile app.

### Phase 2 (after limited launch — keep the code ready for these, don't build them)

Payment gateway for subscriptions, Plus/VIP features live, follow users / friends' experiences, group plans, invite friends (referral), yearly "Your Year in Experiences", smart notifications, campaign tools, business analytics dashboard.

### Phase 3

Smart Life Planner, VYBE Club, Concierge, advanced business tools, new cities.

---

## Part 3 — Architecture

- **Modular monolith** (NestJS) — modules communicate only through exported services.
- **Monorepo** (pnpm + Turborepo).
- **Web = Next.js (App Router) PWA**, RTL, also hosts the business panel and admin (route groups).
- PostgreSQL (Prisma), Redis (cache + BullMQ queues), S3-compatible storage, Docker.

### Repository layout

```
vybe/
├── CLAUDE.md
├── docs/
│   ├── BUILD_SPEC.md        ← this file
│   ├── DECISIONS.md         ← dated decisions log
│   └── TASKS.md             ← progress checklist (copy of Part 9)
├── apps/
│   ├── api/                 ← NestJS
│   │   ├── prisma/schema.prisma
│   │   └── src/
│   │       ├── main.ts
│   │       ├── common/       (guards, filters, interceptors, pagination, i18n)
│   │       ├── adapters/     (sms, maps, storage, payment, push) — interfaces + providers
│   │       └── modules/
│   │           ├── identity/ users/ businesses/ categories/ cities/
│   │           ├── services/ events/ discovery/ planner/ passport/
│   │           ├── subscriptions/ campaigns/ notifications/
│   │           ├── analytics/ admin/ flags/ reports/ media/
│   └── web/                 ← Next.js
│       └── app/
│           ├── (user)/       home, explore, place/[slug], event/[id], plan, passport, profile
│           ├── (business)/   biz/...
│           ├── (admin)/      admin/...
│           └── (auth)/       login
├── packages/
│   ├── shared/              ← types, zod schemas, constants, enums
│   └── ui/                  ← design tokens + shared components
├── infra/
│   ├── docker/              ← Dockerfiles
│   ├── compose/             ← docker-compose.dev.yml, docker-compose.prod.yml
│   └── k8s/                 ← (phase 2) manifests / helm
└── .github/workflows/       ← ci.yml, deploy-staging.yml, deploy-prod.yml
```

### Adapters (swap vendors without touching business code)

| Adapter        | Interface                                   | MVP provider                            | Notes                       |
| -------------- | ------------------------------------------- | --------------------------------------- | --------------------------- |
| SmsAdapter     | `sendOtp(phone, code)`                      | Kavenegar (or similar Iranian SMS)      | `ConsoleSmsProvider` in dev |
| MapsAdapter    | `geocode`, `reverseGeocode`, static map URL | Neshan                                  |                             |
| StorageAdapter | `putObject`, `getSignedUrl`, `delete`       | S3-compatible (e.g. ArvanCloud / MinIO) | MinIO in dev                |
| PaymentAdapter | `createPayment`, `verify`                   | stub only in MVP                        | Zarinpal/IDPay in phase 2   |
| PushAdapter    | `send(userId, payload)`                     | Web Push (VAPID)                        |                             |

Select provider by env var (e.g. `SMS_PROVIDER=kavenegar|console`).

---

## Part 4 — Data model (Prisma)

> All IDs are `cuid()`. All timestamps UTC. Soft delete via `deletedAt` where noted.
> Write migrations expand → contract (see CLAUDE.md).

```prisma
enum Role            { USER BUSINESS_OWNER ADMIN }
enum BusinessStatus  { PENDING APPROVED REJECTED SUSPENDED }
enum EventStatus     { DRAFT PENDING PUBLISHED CANCELLED }
enum SavedTarget     { BUSINESS EVENT SERVICE }
enum PlannerStatus   { PLANNED DONE SKIPPED }
enum SubscriberType  { USER BUSINESS }
enum PlanTier        { FREE PLUS VIP }
enum SubStatus       { ACTIVE EXPIRED CANCELLED }
enum Visibility      { PUBLIC PRIVATE }
enum Companion       { SOLO FRIENDS DATE GROUP FAMILY }
enum PriceLevel      { LOW MID HIGH }
enum AnalyticsType   { VIEW_BUSINESS VIEW_EVENT CLICK_CONTACT CLICK_BOOKING SAVE CHECKIN SHARE_CARD }
enum ReportStatus    { OPEN RESOLVED DISMISSED }

model User {
  id            String   @id @default(cuid())
  phone         String   @unique
  name          String?
  username      String?  @unique
  avatarUrl     String?
  bio           String?
  role          Role     @default(USER)
  cityId        String?
  city          City?    @relation(fields: [cityId], references: [id])
  visibility    Visibility @default(PUBLIC)
  interests     UserInterest[]
  savedItems    SavedItem[]
  plannerItems  PlannerEntry[]
  passport      PassportEntry[]
  stamps        UserStamp[]
  businesses    Business[] @relation("Owner")
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  deletedAt     DateTime?
}

model City {
  id        String  @id @default(cuid())
  slug      String  @unique
  name      String          // Persian
  enabled   Boolean @default(false)
  lat       Float
  lng       Float
  areas     Area[]
}

model Area {               // neighborhood
  id      String @id @default(cuid())
  cityId  String
  city    City   @relation(fields: [cityId], references: [id])
  name    String
  slug    String
  @@unique([cityId, slug])
}

model Category {
  id        String  @id @default(cuid())
  slug      String  @unique
  name      String
  icon      String?
  order     Int     @default(0)
  enabled   Boolean @default(false)
  parentId  String?
  parent    Category?  @relation("CatTree", fields: [parentId], references: [id])
  children  Category[] @relation("CatTree")
}

model Interest {           // user-facing tags chosen at onboarding
  id    String @id @default(cuid())
  slug  String @unique
  name  String
  users UserInterest[]
}
model UserInterest {
  userId     String
  interestId String
  user       User     @relation(fields: [userId], references: [id])
  interest   Interest @relation(fields: [interestId], references: [id])
  @@id([userId, interestId])
}

model Business {
  id           String  @id @default(cuid())
  slug         String  @unique
  ownerId      String
  owner        User    @relation("Owner", fields: [ownerId], references: [id])
  name         String
  description  String?
  categoryId   String
  cityId       String
  areaId       String?
  address      String?
  lat          Float?
  lng          Float?
  phone        String?
  instagram    String?
  website      String?
  bookingUrl   String?
  priceLevel   PriceLevel?
  coverUrl     String?
  gallery      Media[]
  openingHours Json?          // { sat: [["09:00","23:00"]], ... }
  tags         String[]       // for quick filter: companion/time tags
  status       BusinessStatus @default(PENDING)
  qrToken      String  @unique @default(cuid())   // printed QR → /c/{qrToken}
  services     Service[]
  events       Event[]
  isFoundingPartner Boolean @default(false)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  deletedAt    DateTime?
  @@index([cityId, categoryId, status])
}

model Service {
  id          String  @id @default(cuid())
  businessId  String
  business    Business @relation(fields: [businessId], references: [id])
  title       String
  description String?
  priceFrom   Int?          // Toman
  priceTo     Int?
  durationMin Int?
  bookingUrl  String?
  active      Boolean @default(true)
}

model Event {
  id          String  @id @default(cuid())
  businessId  String?
  business    Business? @relation(fields: [businessId], references: [id])
  title       String
  description String?
  categoryId  String
  cityId      String
  areaId      String?
  venueName   String?
  lat         Float?
  lng         Float?
  startsAt    DateTime
  endsAt      DateTime?
  priceFrom   Int?
  capacity    Int?           // only show "x seats left" if set and real
  ticketUrl   String?
  coverUrl    String?
  tags        String[]
  status      EventStatus @default(PENDING)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  @@index([cityId, startsAt, status])
}

model Media {
  id          String  @id @default(cuid())
  key         String          // storage key
  url         String
  width       Int?
  height      Int?
  blurhash    String?
  businessId  String?
  business    Business? @relation(fields: [businessId], references: [id])
  uploadedBy  String
  createdAt   DateTime @default(now())
}

model SavedItem {
  id         String  @id @default(cuid())
  userId     String
  user       User    @relation(fields: [userId], references: [id])
  targetType SavedTarget
  targetId   String
  createdAt  DateTime @default(now())
  @@unique([userId, targetType, targetId])
}

model PlannerEntry {
  id          String  @id @default(cuid())
  userId      String
  user        User    @relation(fields: [userId], references: [id])
  title       String
  targetType  SavedTarget?
  targetId    String?
  startsAt    DateTime
  endsAt      DateTime?
  remindAt    DateTime?
  note        String?
  status      PlannerStatus @default(PLANNED)
  createdAt   DateTime @default(now())
  @@index([userId, startsAt])
}

model CheckIn {
  id          String  @id @default(cuid())
  userId      String
  businessId  String
  createdAt   DateTime @default(now())
  @@index([businessId, createdAt])
  @@index([userId, createdAt])
}

model PassportEntry {
  id          String  @id @default(cuid())
  userId      String
  user        User    @relation(fields: [userId], references: [id])
  businessId  String?
  eventId     String?
  categoryId  String
  title       String
  note        String?
  photoUrl    String?
  rating      Int?           // 1–5, only allowed if checkInId set
  checkInId   String? @unique
  verified    Boolean @default(false)   // true when linked to a CheckIn
  visibility  Visibility @default(PUBLIC)
  happenedAt  DateTime
  createdAt   DateTime @default(now())
  @@index([userId, happenedAt])
}

model Stamp {               // definitions, managed in admin
  id          String @id @default(cuid())
  slug        String @unique
  name        String
  description String
  iconUrl     String
  rule        Json           // e.g. { "type":"count", "categorySlug":"food-dining", "count":5 }
  users       UserStamp[]
}
model UserStamp {
  userId    String
  stampId   String
  user      User  @relation(fields: [userId], references: [id])
  stamp     Stamp @relation(fields: [stampId], references: [id])
  earnedAt  DateTime @default(now())
  @@id([userId, stampId])
}

model Plan {
  id             String @id @default(cuid())
  subscriberType SubscriberType
  tier           PlanTier
  name           String
  priceMonthly   Int?         // Toman; null = free
  priceYearly    Int?
  active         Boolean @default(true)
  entitlements   PlanEntitlement[]
  @@unique([subscriberType, tier])
}
model PlanEntitlement {
  id      String @id @default(cuid())
  planId  String
  plan    Plan   @relation(fields: [planId], references: [id])
  key     String          // e.g. "planner.advanced", "biz.analytics", "biz.featured_slots"
  value   Json            // true | number | object
  @@unique([planId, key])
}
model Subscription {
  id             String @id @default(cuid())
  subscriberType SubscriberType
  subscriberId   String          // userId or businessId
  planId         String
  status         SubStatus @default(ACTIVE)
  startsAt       DateTime
  endsAt         DateTime?
  source         String          // "admin" | "founding_partner" | "payment"
  createdAt      DateTime @default(now())
  @@index([subscriberType, subscriberId, status])
}

model Campaign {            // featured placements (labelled «ویژه»)
  id          String @id @default(cuid())
  businessId  String
  placement   String          // "home_featured" | "category_top"
  cityId      String
  categoryId  String?
  startsAt    DateTime
  endsAt      DateTime
  active      Boolean @default(true)
}

model HomeSection {         // admin-curated home content
  id       String @id @default(cuid())
  cityId   String
  title    String
  type     String           // "curated_list" | "this_week" | "near_me" | "trending"
  items    Json             // [{targetType, targetId}]
  order    Int
  active   Boolean @default(true)
}

model AnalyticsEvent {
  id         String @id @default(cuid())
  type       AnalyticsType
  userId     String?
  anonId     String?
  businessId String?
  eventId    String?
  meta       Json?
  createdAt  DateTime @default(now())
  @@index([businessId, type, createdAt])
}

model FeatureFlag {
  key        String @id
  enabled    Boolean @default(false)
  rollout    Int     @default(0)    // 0–100 %
  cities     String[]
  tiers      String[]
  updatedAt  DateTime @updatedAt
}

model Report {
  id         String @id @default(cuid())
  reporterId String
  targetType String         // business | event | passport_entry | user
  targetId   String
  reason     String
  status     ReportStatus @default(OPEN)
  createdAt  DateTime @default(now())
}

model OtpCode {
  id         String @id @default(cuid())
  phone      String
  codeHash   String
  expiresAt  DateTime
  attempts   Int    @default(0)
  createdAt  DateTime @default(now())
  @@index([phone, createdAt])
}

model RefreshToken {
  id         String @id @default(cuid())
  userId     String
  tokenHash  String @unique
  expiresAt  DateTime
  revokedAt  DateTime?
}
```

---

## Part 5 — API (REST, `/api/v1`)

Conventions: JSON, zod/class-validator DTOs, cursor pagination `?cursor=&limit=`, error shape `{ code, message, details? }`.
Auth: `Authorization: Bearer <access>`; refresh via httpOnly cookie.

### Identity

| Method | Path              | Notes                                                   |
| ------ | ----------------- | ------------------------------------------------------- |
| POST   | /auth/otp/request | `{phone}` · rate limit: 1/min, 5/hour per phone+IP      |
| POST   | /auth/otp/verify  | `{phone, code}` → access + refresh; creates user if new |
| POST   | /auth/refresh     | rotates refresh token                                   |
| POST   | /auth/logout      | revokes refresh                                         |

### Users

| GET/PATCH | /me | profile, city, visibility |
| PUT | /me/interests | `{interestIds[]}` |
| GET | /users/:username | public profile + public passport highlights |

### Catalog

| GET | /cities, /cities/:slug/areas | enabled only |
| GET | /categories | enabled only (admin sees all) |
| GET | /interests | |

### Discovery

| GET | /discover/home?city= | admin HomeSections + featured (labelled) + this week |
| GET | /discover/search?q=&city=&category=&area=&price=&date=&near=lat,lng | Postgres full-text + filters |
| GET | /discover/now?city=&minutes=&companion=&budget=&near= | quick filter "الان چی کار کنم؟" → max 7 results |
| GET | /businesses/:slug | logs VIEW_BUSINESS |
| GET | /events/:id | logs VIEW_EVENT |
| POST | /track/click | `{type: CLICK_CONTACT|CLICK_BOOKING, businessId?, eventId?}` |

Ranking rule: organic results are sorted by relevance/distance/quality. Campaign items are injected in fixed slots and always returned with `featured: true` (UI shows «ویژه»). Paid status never changes organic order.

### Planner

| GET/POST/DELETE | /me/saved | one-tap save; works for guests via local storage, synced after login |
| GET/POST/PATCH/DELETE | /me/planner | `?from=&to=`; reminder job queued on `remindAt` |

### Passport

| POST | /checkin/:qrToken | must be logged in · 1 check-in per user per business per 4h · creates CheckIn, logs CHECKIN |
| GET/POST/PATCH/DELETE | /me/passport | create entry (optionally with `checkInId` → verified, rating allowed) |
| POST | /me/passport/:id/photo | signed upload |
| GET | /me/passport/stats | counts per category, progress to next stamps |
| GET | /me/stamps | earned + locked (with progress) |
| GET | /me/passport/:id/card | PNG share card (1080×1920 + 1080×1080), rendered server-side |

Stamp evaluation runs in a BullMQ job after every new passport entry.

### Business panel (`role=BUSINESS_OWNER`, owns the business)

| POST | /biz | create business (status PENDING) |
| GET/PATCH | /biz/:id | profile, hours, links |
| CRUD | /biz/:id/services | |
| CRUD | /biz/:id/events | new events → PENDING until admin approves |
| POST | /biz/:id/media | signed upload |
| GET | /biz/:id/qr | printable QR (PNG/PDF) for `/c/{qrToken}` |
| GET | /biz/:id/stats?from=&to= | views, contact clicks, booking clicks, saves, check-ins (entitlement decides detail level) |

### Admin (`role=ADMIN`)

CRUD for users, businesses (approve/reject/suspend), events (approve), categories, cities/areas, interests, stamps, home sections, campaigns, plans & entitlements, subscriptions (manual activate), feature flags, reports.

### System

| GET | /health/live, /health/ready | ready = DB + Redis |
| GET | /flags | flags resolved for current user/city/tier |

---

## Part 6 — Frontend (Next.js PWA)

### User app — bottom tabs: کشف · برنامه · پاسپورت · پروفایل

| Route         | Screen              | Key elements                                                                                                          |
| ------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------- |
| /login        | OTP login           | phone → code (auto-read), friendly copy                                                                               |
| /onboarding   | interests + city    | max 3 steps, skippable                                                                                                |
| /             | Home (کشف)          | "امشب چی؟" quick filter on top · 5–7 curated cards · this week · near me · featured (labelled)                        |
| /explore      | search & filters    | category chips, area, price, date, map toggle                                                                         |
| /place/[slug] | business page       | full-bleed cover, gallery, services, hours, map, call + booking buttons (tracked), save, "n نفر این هفته رفتن" (real) |
| /event/[id]   | event page          | date (Jalali), venue, price, ticket button, add to calendar                                                           |
| /plan         | planner             | week view (Jalali), saved list, reminders                                                                             |
| /passport     | Experience Passport | stamp album, category stats, progress bars, entries timeline                                                          |
| /passport/new | log experience      | photo, note, rating (only if checked-in)                                                                              |
| /c/[qrToken]  | check-in            | stamp animation + haptic → share card                                                                                 |
| /u/[username] | public profile      | selected experiences                                                                                                  |
| /profile      | settings            | city, visibility, logout                                                                                              |

### Business panel — /biz

Dashboard (stats), profile editor, services, events, media, QR download, subscription status.

### Admin — /admin

Tables with filters for every admin resource; approval queues for businesses & events; flag toggles; home section builder.

### UX rules (summary — full list in CLAUDE.md)

Dark mode default · RTL · Jalali dates · Persian digits · skeleton loaders · optimistic save · save before sign-up · real numbers only · «ویژه» label on paid slots · short friendly Persian copy · empty states suggest an action.

---

## Part 7 — Key flows

**Check-in & stamp**

1. Business prints QR from panel → URL `https://vybe.ir/c/{qrToken}`.
2. User scans with phone camera → PWA opens /c/{qrToken} (login if needed, then return).
3. API validates token, cooldown → creates CheckIn → returns business info.
4. UI: stamp animation + vibrate → "ثبت تجربه" prefilled (business, category, time).
5. Save → PassportEntry(verified) → job evaluates stamps → new stamp toast → share card.

**Save → plan → remind**
Save (one tap, guest allowed) → "Add to plan" picks Jalali date/time → PlannerEntry with remindAt → BullMQ delayed job → web push + in-app notification.

**Business onboarding**
Sign up with OTP → create business (PENDING) → admin approves → Founding Partner flag → Plus subscription (source=founding_partner, 3 months) → QR ready.

---

## Part 8 — DevOps & quality

- **Environments:** dev (docker compose), staging (prod-like, seeded data), production.
- **CI (every PR):** install → lint → typecheck → unit tests → build → e2e core loop (Playwright) on ephemeral stack.
- **CD:** merge to `main` → image tagged `version+sha` → deploy to staging automatically → manual promote to prod.
- **Zero-downtime:** MVP = blue-green behind Traefik/Nginx on 1–2 servers; phase 2 = Kubernetes rolling + canary (~5%).
- **Rollback:** redeploy previous image tag; DB stays compatible thanks to expand → contract migrations.
- **Feature flags:** every new user-facing feature off by default; rollout by %, city, tier.
- **Observability:** Sentry (api + web), structured JSON logs with requestId, Prometheus metrics + Grafana, alert on error rate and p95 latency.
- **Backups:** daily Postgres backup + PITR; monthly restore test.
- **Performance targets:** API p95 < 200ms on discovery endpoints; LCP < 2.5s on 4G; images via CDN with responsive sizes.
- **Security:** OTP rate limits, refresh-token rotation, role guards, signed upload URLs, input validation everywhere, no PII in logs.
- **PWA updates:** new service worker activates on next open; previous static assets kept one release.

---

## Part 9 — Build plan (do in order)

Each task = one branch + one Claude Code session. Format for every task:
**Goal · Scope · Acceptance**. Always: plan first, wait for approval, then implement, then lint/typecheck/tests, then update `docs/TASKS.md`.

### Stage A — Foundation

- [ ] **A1 Monorepo & tooling** — pnpm + Turborepo, apps/api (NestJS), apps/web (Next.js), packages/shared, packages/ui, ESLint, Prettier, tsconfig strict, Husky + commitlint.
      _Acceptance:_ `pnpm dev` runs both apps; `pnpm lint typecheck test` green.
- [ ] **A2 Local infra** — docker-compose.dev (Postgres, Redis, MinIO, Mailhog-like SMS console), .env.example, Makefile/scripts.
      _Acceptance:_ one command boots everything; api connects to DB/Redis.
- [ ] **A3 CI pipeline** — GitHub Actions: lint, typecheck, test, build, docker image with version+sha tag.
      _Acceptance:_ PR shows all checks; failing test blocks merge.
- [ ] **A4 Platform basics** — health endpoints, config module (zod-validated env), structured logger with requestId, global error filter, Sentry, rate limiter.
      _Acceptance:_ /health/ready fails when DB down; errors appear in Sentry.
- [ ] **A5 Adapters** — interfaces + dev providers for SMS, Storage, Maps, Push, Payment (stub).
      _Acceptance:_ unit tests per adapter; switching provider via env works.
- [ ] **A6 Feature flags module** — model, admin API, `/flags`, server helper `isEnabled(key, ctx)`, web hook `useFlag`.
      _Acceptance:_ toggling a flag changes behavior without deploy.
- [ ] **A7 Design system** — tokens (dark/light), Tailwind theme, Vazirmatn, RTL base, core components (Button, Card, Chip, Sheet, Tabs, Skeleton, Toast, EmptyState), Jalali date utils.
      _Acceptance:_ storybook-like `/dev/ui` page renders all components in both themes.

### Stage B — Data & identity

- [ ] **B1 Prisma schema** from Part 4 + seed (cities, areas, 7 categories with 3 enabled, interests, plans + entitlements, starter stamps).
      _Acceptance:_ `prisma migrate dev` + seed succeed; seed is idempotent.
- [ ] **B2 Auth** — OTP request/verify, JWT access + rotating refresh, guards, roles.
      _Acceptance:_ tests for rate limit, wrong code, expiry, refresh rotation.
- [ ] **B3 Login + onboarding UI** — /login, /onboarding.
      _Acceptance:_ new user completes login → interests → city in < 60s.
- [ ] **B4 Profile** — /me, interests, visibility, /profile UI.

### Stage C — Supply side

- [ ] **C1 Businesses API** — create/update, hours, links, status, slug, qrToken.
- [ ] **C2 Media upload** — signed uploads, resize variants, blurhash.
- [ ] **C3 Services & Events API** — CRUD, event approval flow.
- [ ] **C4 Business panel UI** — /biz dashboard, editors, QR download (PNG + printable PDF).
      _Acceptance (C1–C4):_ a business owner can create a full page with photos, services and an event; event stays hidden until approved.

### Stage D — Discovery

- [ ] **D1 Admin essentials** — approve businesses/events, categories, cities, home sections.
- [ ] **D2 Discovery API** — home, search (Postgres FTS + trigram), filters, near-me, `now` quick filter, campaign injection with `featured`.
      _Acceptance:_ tests prove featured items never reorder organic results.
- [ ] **D3 Analytics tracking** — view/click/save/checkin events; async insert via queue.
- [ ] **D4 Discovery UI** — home, explore, place page, event page; skeletons; tracked buttons.
      _Acceptance:_ home loads with skeleton then content; LCP < 2.5s on throttled 4G.

### Stage E — Planner

- [ ] **E1 Saved items** — guest local save + sync on login.
- [ ] **E2 Planner API + reminders** — BullMQ delayed jobs, web push.
- [ ] **E3 Planner UI** — Jalali week view, add-to-plan sheet.
      _Acceptance:_ reminder arrives at set time (test with short delay).

### Stage F — Passport

- [ ] **F1 Check-in** — /checkin/:qrToken with cooldown; /c/[qrToken] page with animation + haptic.
- [ ] **F2 Passport entries** — CRUD, photo, rating only when verified.
- [ ] **F3 Stamps engine** — rule evaluation job, earned/locked with progress.
- [ ] **F4 Share card** — server-rendered PNG (story + square), RTL text, brand style.
- [ ] **F5 Passport UI** — stamp album, stats, timeline, public profile highlights.
      _Acceptance (Stage F):_ the full core loop from Part 1 works end to end on staging.

### Stage G — Monetization groundwork

- [ ] **G1 Subscriptions & entitlements** — models, `hasEntitlement(subject, key)` helper, admin manual activation, Founding Partner flow.
- [ ] **G2 Business stats** — /biz stats endpoint + dashboard cards (detail level by entitlement).
      _Acceptance:_ changing a plan's entitlement in admin changes what a business sees, no deploy.

### Stage H — Launch readiness

- [ ] **H1 Reports & moderation** — report button, admin queue.
- [ ] **H2 PWA** — manifest, icons, offline shell, update strategy (activate on next open).
- [ ] **H3 E2E suite** — Playwright: core loop, business onboarding, admin approval.
- [ ] **H4 Staging + production deploy** — blue-green, backups, alerts, runbook in docs.
- [ ] **H5 Perf & security pass** — indexes, caching for home/discovery, headers, rate limits review.
      _Acceptance:_ deploy + rollback rehearsed on staging with zero downtime.

---

## Part 10 — Open decisions (ask before assuming)

- Plan prices and billing period (monthly / yearly).
- Launch city and the exact neighborhoods.
- SMS and storage provider accounts.
- Final brand colors / logo (tokens in packages/ui are placeholders).
- Domain name.

Record each decision in `docs/DECISIONS.md` with the date when it's made.
