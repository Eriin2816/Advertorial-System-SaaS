# Mobile Testing Checklist

What was verified by automation (✅, Chromium emulated viewport against the
production build) and what still needs a real device (☐).

## Already verified (2026-07-11, emulated 375×812 + 1280×800, prod build)

- ✅ Login page renders single-column at 375px; fields 44px+/16px (no iOS zoom)
- ✅ Sign-in → dashboard; drawer opens/closes (hamburger, backdrop, after nav)
- ✅ Drafts: mobile card list; desktop table unchanged
- ✅ Approvals: stacked card, full-width 44px Approve / Request revision / Reject;
  full revision-request flow submitted end-to-end (feedback required + persisted)
- ✅ Draft detail renders single-column; version badges wrap
- ✅ Generator single-column with honest missing-API-key notice
- ✅ Analytics stacks; tables scroll inside cards
- ✅ Desktop 1280px regression: persistent sidebar, side-by-side approvals
- ✅ Manifest served logged-out (200); `sw.js` with `no-cache` + `Service-Worker-Allowed: /`
- ✅ SW activates in prod; cache contains **only** `/_next/static/*`, `/icons/*`, favicon
- ✅ Logout: redirected to login; cache still static-only; `/drafts` fetch returns a
  server redirect (network), never cached content

## iPhone (Safari)

1. Open the deployed URL in Safari and sign in.
2. ☐ No horizontal scrolling on Overview, Drafts, Approvals, Generator, Analytics, Settings.
3. ☐ Tapping inputs does not zoom the page.
4. ☐ Drawer: opens from ☰, closes on backdrop tap / navigation; background doesn't scroll behind it.
5. ☐ Approve/reject a draft with one thumb — buttons are comfortably tappable.
6. ☐ Notch/Dynamic Island: header and drawer content not obscured (safe-area).

## Installed iPhone PWA

1. Safari → Share → **Add to Home Screen** (steps also shown on Settings).
2. ☐ Home-screen icon shows the AdvertsAI mark (not a screenshot).
3. ☐ Launches full-screen (standalone, no Safari chrome), splash uses brand colors.
4. ☐ Sign in, browse, force-quit, relaunch — session persists.
5. ☐ Airplane mode → open app → branded offline page with Retry; no stale private data.
6. ☐ Sign out, relaunch: login screen, no cached authenticated content.

## Android Chrome

1. Open the deployed URL, sign in.
2. ☐ Chrome offers "Install app" (menu or banner); Settings card's Install button works.
3. ☐ Same layout checks as iPhone steps 2–5.

## Installed Android PWA

1. Install via the prompt.
2. ☐ Maskable icon renders correctly (no white box) in launcher.
3. ☐ Standalone window, brand theme color in the status bar.
4. ☐ Offline → branded offline page; Retry recovers when back online.

## Tablet (768px)

- ☐ Drawer nav still used (sidebar appears only ≥1024px); tables show full columns.

## Desktop

- ☐ Everything identical to pre-mobile release (sidebar, tables, forms, modals).

## Feature flows to repeat on any device

- **Authentication**: bad password shows error; good password lands on Overview.
- **Logout**: from avatar dropdown; back-button/deep-link to `/drafts` must land on login.
- **Navigation**: every sidebar/drawer section reachable; active state correct.
- **Forms**: brand create, product node create, settings — labels visible, errors readable, no zoom.
- **Generator**: run a generation (needs `ANTHROPIC_API_KEY`); pending state readable on phone.
- **Approvals**: approve one draft, request revision on another (feedback required).
- **Analytics**: funnel bars, tables scroll inside cards, no page-level horizontal scroll.
- **Offline**: airplane mode navigation → offline page; assets still styled.
