# VYBE — Project Context for Claude Code

## What VYBE is
A two-sided lifestyle & experience platform for the Iranian market (Persian, RTL).
Users: Discover → Plan → Experience → Remember (Experience Passport).
Businesses: free profile page; paid plans (Business Plus / VIP) for visibility, campaigns, analytics.
VYBE never holds customer money: bookings and tickets go through the business's own link.
Revenue = subscriptions only (User: Free/Plus/VIP, Business: Free/Plus/VIP).

## Current phase
MVP. Full spec: docs/PRD.md. Data model: docs/DATA_MODEL.md. Backlog: docs/TASKS.md.
Only build what is in the current task. If something seems needed but is out of scope, ask — don't build it.

### NOT in MVP (never add these unless a task says so)
Social feed, in-app chat, wallet, payouts/settlement, complex recommendation engine,
concierge, integrated booking/payment, complex loyalty/points system.

## Stack
- Monorepo: pnpm workspaces + Turborepo
- apps/api: NestJS (Modular Monolith), PostgreSQL via Prisma, Redis + BullMQ
- apps/web: Next.js (App Router), Tailwind, RTL, font: Vazirmatn; also served as PWA
- apps/admin: Next.js admin panel (can start as a route group inside apps/web)
- packages/shared: shared TypeScript types, zod schemas, constants
- Auth: phone number + SMS OTP, JWT access + refresh tokens
- Storage: S3-compatible; Maps: Neshan; Payment gateway: only for subscription purchase
- Dates: store UTC; display Jalali (Shamsi) calendar in the UI

## Backend modules (apps/api/src/modules/*)
identity, users, businesses, categories, discovery, events, services, planner,
passport (incl. QR check-in + stamps), social, subscriptions, campaigns,
notifications, admin, analytics, flags.
Rules:
- A module talks to another module only through its exported service, never its repository/tables.
- Each module: controller, service, dto/, tests next to the code (*.spec.ts).
- Plan features are read from the `PlanEntitlement` table, never hard-coded `if (plan === 'VIP')`.
- Subscriptions support two subscriber types: USER and BUSINESS.

## Core rules of the product (enforce in code)
- Paid placement is always labeled "ویژه" and never changes organic ranking.
- Reviews/ratings only after a verified QR check-in.
- Every click on contact/booking links is logged as an analytics event.

## Reliability & DevOps rules (non-negotiable)
- Migrations are expand → contract: add new columns/tables first, keep old ones working,
  remove old ones only in a LATER release. Never rename or drop a column in the same release
  as the code that stops using it. The previous release must always run against the new schema.
- Every new user-facing feature ships behind a feature flag (module `flags`), default OFF.
  Flags can target: percentage of users, city, plan. Read flags server-side and expose to web via /api/v1/flags.
- Breaking API changes go to a new version (/api/v2); v1 stays alive until clients migrate.
- Every app exposes /health/live and /health/ready (ready checks DB + Redis).
- Docker images are tagged with version + git SHA, never `latest`. Config only via env vars.
- External providers (SMS, maps, payment, storage, push) live behind an interface in
  `apps/api/src/adapters/*`; business code never imports a vendor SDK directly.
- Plans, prices, categories, cities and home-page content come from the DB / admin panel, never hard-coded.
- PWA service worker: new version activates on next app open, never mid-session.
- Log as structured JSON with a request id; report errors to Sentry.
- A task is not done until lint, typecheck, unit tests and the E2E core-loop test pass in CI.

## Design system & UX (apply to every UI you touch)
Brand feeling: "a cool friend who always knows where to go tonight" — energetic, warm, trustworthy.
Never feel like a booking form or a business directory. Every screen moves the user from thinking to going.

### Theme tokens (define once in packages/ui/tokens + Tailwind theme; never hard-code colors)
- Dark mode is the default; light mode must also work. Use CSS variables, switch via `data-theme`.
- `--bg`: very dark navy (e.g. #0E1220), not pure black. `--surface`: slightly lighter navy for cards.
- `--accent`: sunset gradient coral → amber (e.g. #FF5A5F → #FFB547). Use ONLY for primary CTAs,
  passport stamps and active states. Scarcity of the accent is what makes it findable.
- `--success`: mint green, only for "confirmed / saved / checked-in".
- `--text` / `--text-muted`: high contrast; meet WCAG AA on both themes.
- Font: Vazirmatn (or IRANSansX), self-hosted. Bold, large headings; simple readable body text.
- Radius 16px on cards, 12px on buttons. Spacing scale of 4/8. Soft shadows only in light mode.

### Layout & navigation
- Fully RTL (`dir="rtl"`), logical CSS properties (ps/pe, ms/me), never left/right.
- Jalali (Shamsi) dates and Persian digits in the UI.
- Bottom tab bar with 4 tabs = the 4 pillars: کشف، برنامه، پاسپورت، پروفایل.
- Primary actions sit in the thumb zone (bottom of screen). Min touch target 44px.
- Cards are full-bleed images with minimal text: name, distance, time, price.

### Psychology rules (implement as product behavior, not decoration)
- Fewer choices: home shows 5–7 curated picks, not endless lists. The "الان چی کار کنم؟" filter
  (time / with whom / budget) is the main entry point.
- Collection: Passport looks like a stamp album with empty slots for next stamps and progress
  bars ("۳ از ۱۰ کافه").
- Peak moment: QR check-in plays a short stamp animation + subtle haptic (navigator.vibrate) —
  make it screenshot-worthy and always offer the shareable card right after.
- Social proof: only real numbers ("۱۲ نفر این هفته رفتن", "دوستت اینجا بوده"). Never fake counts.
- Urgency only when true (real capacity / real end date). No fake FOMO, no dark patterns.
- Low friction: "save" works with one tap before sign-up; ask for sign-up after the first save.
- Paid placements always carry the «ویژه» label.

### Motion & perceived speed
- Short, soft transitions (150–250ms), respect `prefers-reduced-motion`.
- Skeleton loaders instead of spinners; optimistic UI for save / add-to-calendar.
- Images: responsive sizes, lazy-loaded, blur placeholder.

### Imagery & copy
- Real photos of people in the experience; no stock photos, no empty venue shots.
- Tone: short, friendly, conversational Persian («امشب چی؟»، «یه تجربه‌ی تازه منتظرته»). Never formal/bureaucratic.
- Empty states always suggest a next action, never just "موردی یافت نشد".

## Conventions
- TypeScript strict. No `any`.
- API: REST, /api/v1, DTOs validated with class-validator; errors in a consistent shape.
- DB changes only via Prisma migrations. Never edit an applied migration.
- UI text in Persian; code, comments, commit messages in English.
- Commits: Conventional Commits (feat:, fix:, chore:, ...).

## Commands
- pnpm install
- pnpm dev            # all apps
- pnpm --filter api test
- pnpm --filter api prisma migrate dev
- pnpm lint && pnpm typecheck

## Working with me (the human developer)
- I write most of the frontend UI myself. Don't restyle or rewrite my components unless asked.
- Before any task touching more than 3 files: show a short plan first and wait for my OK.
- After finishing: run lint, typecheck and tests; list changed files; update docs/TASKS.md.
- If a decision isn't covered here or in docs/, ask instead of guessing. Record new decisions in docs/DECISIONS.md.
