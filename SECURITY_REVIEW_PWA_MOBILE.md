# Security Review — PWA & Mobile (AdvertsAI)

Reviewed 2026-07-11 against the production build (`npm run build && npm start`).

## Cache security

- The service worker caches by **allowlist only**: `/_next/static/*`, `/icons/*`,
  `/favicon.ico`. These are public, content-hashed, non-tenant assets.
- Navigations are network-only; HTML is never written to Cache Storage.
- API routes, RSC payloads, auth endpoints, and preview pages are **not
  intercepted at all** (no `respondWith`), so they can never be cached by the SW.
- Non-GET and cross-origin requests are ignored by the SW.
- **Verified**: after browsing Drafts/Approvals/Analytics logged-in, Cache Storage
  contained 16–17 entries, all `/_next/static/*` — zero HTML/API/tenant data.

## Auth behavior

- Auth.js v5 JWT session cookie, HttpOnly + SameSite — invisible to the SW and
  to page JS. Nothing auth-related is stored in localStorage/IndexedDB.
- Middleware gate unchanged; `PUBLIC_PREFIXES` gained only `/manifest.webmanifest`
  and `/sw.js` (both public, static, tenant-free).

## Service worker risks & mitigations

| Risk | Mitigation |
|---|---|
| Stale/compromised SW pinned by browsers | `/sw.js` served `Cache-Control: no-cache, no-store, must-revalidate`; version-named cache purged on activate |
| SW serving private data offline | structural allowlist (above) |
| Scope escalation | scope is `/` by design (app shell); `Service-Worker-Allowed: /` set explicitly |
| Dev-cache confusion | SW unregisters itself outside production |

## Token storage

No tokens client-side beyond the HttpOnly session cookie. Integration
credentials (Slack/Shopify/Figma/Anthropic) remain server-side, encrypted with
`CREDENTIALS_ENCRYPTION_KEY` — untouched by this work.

## Logout behavior

**Verified in prod build**: after sign-out the browser lands on `/login`;
Cache Storage still contains only static assets; a `fetch("/drafts")` returns a
server redirect (`opaqueredirect`) — i.e. the request hit the network and the
middleware, not a cache. Back/deep-link cannot resurrect authenticated content
because no such content was ever cached.

## Offline behavior

Offline navigations get a synthesized branded 503 page (`no-store`). It contains
no user data (static string in `sw.js`).

## Deep-link authorization

Unchanged: every dashboard route resolves the session server-side
(`requireCtx`) and every query is org-scoped; the PWA adds no client-side
routing bypass. Tokenized public previews (`/preview/[token]`) remain
deliberately public and contain only content already shared for review.

## Findings & fixes during this review

1. **Drawer trapped by `backdrop-filter`** — the mobile drawer used
   `position: fixed` inside the topbar, whose `backdrop-blur` made it a
   containing block; the overlay rendered clipped. Fixed by portaling the
   overlay to `<body>` (`src/components/dashboard/mobile-nav.tsx`). Found by
   screenshot verification; UX bug, no security impact.
2. **Decision buttons under 44px** — approvals used the small button size
   (40px) on phones; bumped to the 44px default. Accessibility fix.
3. **Lint: setState-in-effect** in the install prompt — rewritten with
   `useSyncExternalStore`; no behavior change.

No security defects found; the no-private-cache and logout requirements from
the master prompt are met structurally and verified empirically.
