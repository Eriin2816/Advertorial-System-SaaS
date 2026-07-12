import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/server/auth/auth.config";

/**
 * Coarse session gate. Uses the edge-safe config (JWT decode only, no DB).
 * Fine-grained RBAC is enforced in the service layer — this is the outer wall.
 */
const { auth } = NextAuth(authConfig);

// Public by design; each has its own protection:
//  - /api/webhooks/slack: Slack signature verification
//  - /api/analytics/track: rate limiting + schema validation + org key
//  - /api/health: no sensitive data
//  - /api/jobs/run: CRON_SECRET bearer auth inside the route (scheduler path;
//    session-based calls are additionally permission-checked in the handler)
const PUBLIC_PREFIXES = [
  "/login",
  "/register",
  "/invite",
  "/preview", // tokenized draft previews (unguessable capability URLs)
  "/manifest.webmanifest", // PWA manifest (public app metadata only)
  "/sw.js", // service worker (public, allowlist-only caching)
  "/api/auth",
  "/api/webhooks",
  "/api/analytics/track",
  "/api/health",
  "/api/jobs/run",
];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isPublic = PUBLIC_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  const isLoggedIn = !!req.auth?.user;

  if (!isPublic && !isLoggedIn) {
    const login = new URL("/login", req.nextUrl.origin);
    if (pathname !== "/") login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }
  if (isLoggedIn && (pathname === "/login" || pathname === "/register")) {
    return NextResponse.redirect(new URL("/", req.nextUrl.origin));
  }
  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|ico|webp)$).*)"],
};
