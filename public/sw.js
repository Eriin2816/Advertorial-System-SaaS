/**
 * AdvertsAI service worker — SECURITY-FIRST, ALLOWLIST-ONLY caching.
 *
 * What this worker does:
 *  - Cache-first for IMMUTABLE, PUBLIC assets only: hashed Next.js build
 *    files (/_next/static/*), the public brand icons (/icons/*), and the
 *    favicon. These are content-hashed or non-sensitive by construction.
 *  - Network-only for every page navigation, with a self-contained branded
 *    offline fallback when the network is unreachable.
 *  - Everything else (API routes, server actions, data requests) is NOT
 *    intercepted at all — the browser's normal fetch path applies.
 *
 * What this worker NEVER does (see SECURITY_REVIEW_PWA_MOBILE.md):
 *  - Cache HTML pages, API responses, or anything behind authentication.
 *    Logout/back-navigation can therefore never be served private content
 *    from a service-worker cache.
 *  - Queue or replay mutations (no background sync).
 */

const VERSION = "advertsai-sw-v1";
const STATIC_CACHE = `${VERSION}-static`;

// Public, immutable-or-safe asset paths. Nothing else is ever cached.
const CACHEABLE = [/^\/_next\/static\//, /^\/icons\//, /^\/favicon\.ico$/];

const OFFLINE_HTML = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Offline · AdvertsAI</title>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
    background:#f4f5f7;color:#14181f;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;
    padding:24px calc(16px + env(safe-area-inset-right)) calc(24px + env(safe-area-inset-bottom)) calc(16px + env(safe-area-inset-left))}
  .card{max-width:400px;text-align:center;background:#fff;border:1px solid #e2e5ea;
    border-radius:16px;padding:40px 28px;box-shadow:0 1px 3px rgba(20,24,31,.06)}
  .mark{width:56px;height:56px;border-radius:14px;background:#16264d;color:#fff;
    display:inline-flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;margin-bottom:16px}
  h1{font-size:19px;margin:0 0 8px}
  p{font-size:14px;line-height:1.6;color:#5a6372;margin:0 0 20px}
  button{background:#16264d;color:#fff;border:0;border-radius:10px;min-height:44px;
    padding:0 24px;font-size:14px;font-weight:600;cursor:pointer}
  button:active{background:#1d3163}
</style></head>
<body><div class="card">
  <div class="mark">A</div>
  <h1>You&rsquo;re offline</h1>
  <p>AdvertsAI needs a connection for your workspace data. Drafts, approvals,
  and publishing actions are never stored on this device.</p>
  <button onclick="location.reload()">Try again</button>
</div></body></html>`;

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(STATIC_CACHE));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Drop caches from previous worker versions.
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k !== STATIC_CACHE).map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return; // never touch mutations

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // same-origin only

  // Page navigations: network-only + offline fallback. NEVER cached.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(OFFLINE_HTML, {
            status: 503,
            headers: {
              "content-type": "text/html; charset=utf-8",
              "cache-control": "no-store",
            },
          }),
      ),
    );
    return;
  }

  // Immutable public assets: cache-first.
  if (CACHEABLE.some((re) => re.test(url.pathname))) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(STATIC_CACHE);
        const hit = await cache.match(request);
        if (hit) return hit;
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      })(),
    );
    return;
  }

  // Everything else (APIs, data, server actions): not intercepted.
});
