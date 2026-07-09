import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe Auth.js config — no database or Node-only imports.
 * Middleware uses this to decode the session JWT; the full config
 * (credentials provider + DB callbacks) lives in ./index.ts.
 */
export const authConfig = {
  session: { strategy: "jwt", maxAge: 12 * 60 * 60 }, // 12h
  pages: { signIn: "/login" },
  providers: [], // populated in the Node config
  trustHost: true,
} satisfies NextAuthConfig;
