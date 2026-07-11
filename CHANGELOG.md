# Changelog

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
