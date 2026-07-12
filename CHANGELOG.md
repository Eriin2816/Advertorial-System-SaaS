# Changelog

## 2026-07-13 — 14-day free trial system

Commercial flow: 14-day free trial → payment outside AdvertsAI → platform
super admin manually activates full access. **No subscriptions, no Stripe/
PayPal, no in-app checkout, no billing tables.**

### Trial core
- Organization-based trial starting at workspace creation; UTC server
  timestamps are the sole access authority (`src/shared/access.ts`,
  `src/server/services/access/`). States: TRIAL_ACTIVE / TRIAL_EXPIRING /
  TRIAL_EXPIRED / FULL_ACCESS / SUSPENDED.
- Migration `0005` (additive): `access_status` + trial/activation/suspension
  columns on `organizations` (+ index), `trial_notifications`
  (UNIQUE(org,type,channel) idempotency), `full_access_requests`; backfill
  anchors existing orgs at `created_at`.
- Backend enforcement via `requireActiveOrgAccess` inside the service layer
  (~35 chokepoints): generation, review pipeline incl. Slack webhook path,
  draft transitions, publishing, Shopify sync, Figma, experiments,
  competitors/training, brand/node/claim/ad-metric writes, integration
  credential writes, invitations, analytics ingest, job sweep. Expired =
  read-only; all data and integration credentials preserved; activation
  restores everything instantly without reconnection.

### Platform admin
- `/admin` ("Client Trials") gated by `PLATFORM_ADMIN_EMAILS` env allowlist —
  deliberately not an org role, so customers (org super_admins) can never
  manage their own trials. Org list + state filters, extend (1–90d, reasoned),
  custom end date, activate full access (confirm + safe payment reference,
  idempotent), suspend/restore, full-access request inbox, cross-org trial
  audit view. Every action audited into the target org's trail.

### Notifications & scheduler
- Milestones (started/7d/3d/1d/expired/activated) recorded idempotently by the
  existing jobs runner; added GET handler + `vercel.json` daily cron
  (06:00 UTC) with `CRON_SECRET` bearer auth. Trial-expiry itself is
  timestamp-derived — works even if the app is never opened.
- Non-dismissible severity-tiered banner (info → amber ≤3d → red ≤1d/expired/
  suspended), Settings "Plan & access" card, Request Full Access flow.
- Email: no provider exists → interface prepared and documented as deferred
  (`src/server/services/notifications/email.ts`); no fake sends.

### Fixes
- Middleware previously redirected unauthenticated `/api/jobs/run` to login,
  breaking external schedulers (pre-existing) — route is now public-listed and
  self-authenticates (401 without the bearer).

### Docs
- TRIAL_SYSTEM.md, SUPER_ADMIN_TRIAL_GUIDE.md, TRIAL_NOTIFICATION_SYSTEM.md,
  TRIAL_ACCESS_RULES.md, TRIAL_TESTING_CHECKLIST.md, TRIAL_SECURITY_REVIEW.md
  + DEPLOYMENT_NOTES update. Verified E2E locally (see testing checklist).

## 2026-07-11 — AdvertsAI rebrand · PWA · mobile

### Rebrand (user-facing only)
- Product renamed **DashboardAI → AdvertsAI** across app metadata, sidebar
  wordmark, public preview footer, Slack blocks, Figma/handoff exports,
  research user-agent, README. Internal identifiers untouched
  (see REBRAND_ADVERTSAI.md).
- New icon set + favicon generated from brand tokens (`scripts/generate-icons.mjs`).

### PWA
- `src/app/manifest.ts` (installable, standalone, maskable icons, brand colors).
- `public/sw.js`: allowlist-only cache (`_next/static`, `icons`, favicon),
  network-only navigations, branded offline page; registered in production
  only (`src/components/pwa/sw-registration.tsx`).
- Install experience: Settings card with Chromium one-click install and iOS
  Add-to-Home-Screen steps (`src/components/pwa/install-prompt.tsx`).
- `/sw.js` + `/manifest.webmanifest` made public in middleware; SW no-cache
  headers in `next.config.ts`.

### Mobile
- Drawer navigation below `lg` (portaled overlay, focus/scroll management,
  safe-area, reduced-motion support); topbar `menuSlot` + collapsed user chip.
- Global primitives: ≥44px touch targets, 16px mobile inputs (no iOS zoom),
  tables scroll inside cards with a readable min-width.
- Drafts: mobile card list. Approvals: stacked layout with full-width
  color-differentiated decision buttons. Draft detail/generator/analytics
  audited and fixed where needed.
- Desktop layout preserved (verified at 1280px).

### Fixes
- Mobile drawer clipped by topbar `backdrop-filter` containing block → portal.
- Install prompt `setState`-in-effect lint error → `useSyncExternalStore`.

### Verification
- `typecheck`, `lint`, production `build` all clean.
- Browser-verified at 375px/1280px on the prod build, including an end-to-end
  revision-request approval flow and the logout/no-private-cache guarantee
  (details: SECURITY_REVIEW_PWA_MOBILE.md, MOBILE_TESTING_CHECKLIST.md).

## Earlier
- Phases 1–4 of the platform build: see PROJECT_PLAN.md / TASKS.md and git
  history (`b4f0aab`, `cc14ca0`, `0c86a3b`, `86c0277`, `aadbfd2`).
