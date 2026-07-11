# PWA Implementation

## Architecture

Minimal, security-first PWA: installable app shell with an allowlist-only
service worker. The app is a multi-tenant SaaS, so **no authenticated content
is ever cached** — offline support is limited to a branded offline page and
instant static-asset loads.

| Piece | Location |
|---|---|
| Manifest | `src/app/manifest.ts` → served at `/manifest.webmanifest` (static) |
| Service worker | `public/sw.js` (hand-written, no workbox) |
| SW registration | `src/components/pwa/sw-registration.tsx` (registers in production, unregisters in dev) |
| Install UI | `src/components/pwa/install-prompt.tsx` (Settings page card) |
| Icons | `public/icons/*` + `src/app/favicon.ico` (see REBRAND_ADVERTSAI.md) |
| Headers | `next.config.ts` — `/sw.js`: `Cache-Control: no-cache, no-store, must-revalidate` + `Service-Worker-Allowed: /`; `/icons/*`: 1-day cache |
| Middleware | `/manifest.webmanifest` and `/sw.js` added to `PUBLIC_PREFIXES` (reachable logged-out) |

## Caching strategy (allowlist only)

`public/sw.js` defines:

```js
const CACHEABLE = [/^\/_next\/static\//, /^\/icons\//, /^\/favicon\.ico$/];
```

- **Navigations** (`request.mode === "navigate"`): network-only. If the network
  fails, a branded offline HTML page is synthesized (503, `no-store`). Pages are
  never cached.
- **Allowlisted static assets**: cache-first (immutable, content-hashed).
- **Everything else** (API calls, RSC payloads, images, auth endpoints): the SW
  does not call `respondWith` at all — requests go straight to the network.
- Non-GET and cross-origin requests are never intercepted.

## Security restrictions

- No user/org/brand/draft/approval/compliance/audit/analytics/Shopify/credential/
  token/session data can enter the cache — the allowlist makes this structural,
  not policy.
- After logout, the cache contains only public static assets; verified in the
  production build (see SECURITY_REVIEW_PWA_MOBILE.md).
- Auth cookies are HttpOnly and untouched by the SW; no tokens in
  localStorage/IndexedDB.

## Installation

- **Chromium (desktop/Android)**: Settings → "Install AdvertsAI" button (uses the
  captured `beforeinstallprompt`), or the browser's own install icon.
- **iOS Safari**: Share → Add to Home Screen (the only path Apple allows); the
  Settings card shows these steps automatically on iOS.

## Update behavior

- `sw.js` is served with `no-cache`, so browsers re-check it on every load.
- New SW versions call `skipWaiting()` + `clients.claim()` and delete caches
  whose name differs from the current `advertsai-sw-v1-static`.
- To force-invalidate all client caches, bump `VERSION` in `public/sw.js`.

## Offline behavior

- Previously loaded static assets serve from cache.
- Any navigation while offline renders the branded AdvertsAI offline page
  with a Retry button; no stale private content can appear.

## Browser limitations

- iOS: no `beforeinstallprompt`; install is manual. Background sync/push are
  not used anywhere.
- Dev mode (`next dev`): SW intentionally unregisters itself to avoid caching
  interfering with HMR — test PWA behavior against `npm run build && npm start`.
