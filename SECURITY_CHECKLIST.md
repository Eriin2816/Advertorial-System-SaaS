# SECURITY_CHECKLIST.md — Tier 3 Production Security

> Living checklist. Every item maps to an implementation location. Status legend:
> ✅ implemented · 🔨 in progress · 📋 planned (with phase) · ⚠️ needs decision before prod

## 1. Authentication & sessions
- [x] ✅ Auth.js v5, credentials provider, bcrypt(12) password hashing — `src/server/auth/`
- [x] ✅ JWT sessions: HttpOnly, Secure (prod), SameSite=Lax cookies (Auth.js defaults)
- [x] ✅ `AUTH_SECRET` ≥ 32 bytes, env-only
- [x] ✅ `token_version` on users — role/permission changes invalidate stale JWTs
- [x] ✅ Password policy: min 10 chars, checked server-side with Zod
- [ ] 📋 (Ph2) OAuth providers, MFA option, password reset via email tokens

## 2. Multi-tenant isolation & authorization
- [x] ✅ Every tenant table carries `org_id`; **every** service function takes an
      authenticated `ctx` and scopes queries by `ctx.orgId`
- [x] ✅ RBAC permission matrix — `src/server/auth/permissions.ts`; services call
      `requirePermission()` before any mutation; UI hides what the role can't do
      (UI hiding is convenience, server checks are authoritative)
- [x] ✅ Org-level authorization on every route: middleware session gate + per-service org check
- [ ] 📋 (at Supabase migration) Postgres RLS policies as defense-in-depth — `drizzle/rls/`

## 3. API & transport protection
- [x] ✅ All dashboard routes & API routes behind session middleware (`src/middleware.ts`)
- [x] ✅ Security headers: CSP, X-Frame-Options DENY, X-Content-Type-Options nosniff,
      Referrer-Policy, Permissions-Policy — `next.config.ts` + middleware
- [x] ✅ CSRF: Auth.js built-in CSRF for auth routes; mutations via server actions
      (Next.js origin-checks server actions) + SameSite=Lax; non-action API mutations
      require same-origin check
- [x] ✅ Rate limiting (in-memory token bucket per IP+route for MVP) on login, register,
      generation, analytics ingest — `src/server/lib/rateLimit.ts`
      ⚠️ prod multi-instance: replace with Redis/Upstash before scaling horizontally
- [x] ✅ Encryption in transit: TLS terminated by platform (Vercel/Supabase enforce HTTPS)

## 4. Input & output validation
- [x] ✅ Zod schemas validate **every** external input: forms, server actions, API
      bodies, webhook payloads, analytics events (size-capped) — `src/shared/schemas/`
- [x] ✅ SQL injection: Drizzle parameterized queries only; no string-built SQL
- [x] ✅ XSS: React auto-escaping; **no `dangerouslySetInnerHTML` anywhere** —
      AI output renders from validated structured JSON (never parsed as HTML);
      the stored markdown preview is export-only
- [x] ✅ AI output validation: strict Zod parse + one repair retry; hard-fail surfaced;
      restricted-claim / sensitive-category post-scan writes `compliance_flags`

## 5. Webhooks
- [x] ✅ Slack: `x-slack-signature` HMAC-SHA256 verification + 5-min timestamp window,
      constant-time compare — `src/server/integrations/slack/verify.ts`
- [ ] 📋 (Ph2) Shopify webhook HMAC verification (`X-Shopify-Hmac-Sha256`)

## 6. Secrets & credentials
- [x] ✅ No secrets in repo: `.env*` git-ignored; `.env.example` documents every var
- [x] ✅ No secrets in frontend: only `NEXT_PUBLIC_`-prefixed non-sensitive vars reach the client
- [x] ✅ Org integration credentials: AES-256-GCM at rest (`CREDENTIALS_ENCRYPTION_KEY`),
      decrypted server-side at call time, UI shows hint (last 4) only
- [x] ✅ Least-privilege API scopes documented per integration (Slack: `chat:write`;
      Shopify Ph2: read-only until publishing phase)
- [x] ✅ Encryption at rest for DB: provided by Supabase/managed Postgres in prod

## 7. Audit & observability
- [x] ✅ Append-only `audit_logs`; helper `audit(ctx, action, entity, metadata)`
- [x] ✅ Sensitive actions logged: invitations, role changes, credential changes, copy
      approval/rejection, publish events, compliance rule changes, experiment launch,
      analytics key creation
- [x] ✅ Structured JSON error logging server-side; user-safe error messages client-side
      (no stack traces / internals leak)
- [x] ✅ Health endpoint `/api/health` (DB reachability + integration config status;
      no secrets in response)

## 8. Application safety rules (product-level)
- [x] ✅ State machine forbids publish without human approval — no bypass path
- [x] ✅ Sensitive claim categories (medical/clinical/financial/weight-loss/legal)
      force `high/critical` risk + explicit approval flag in Slack message
- [x] ✅ AI never receives restricted claims as usable copy input; approved claims only
- [x] ✅ Missing data → `MISSING — requires human input` placeholder, never invented

## 9. Dependencies & supply chain
- [x] ✅ `npm audit` reviewed at each milestone. Accepted exceptions (2026-07-10):
      6 moderate, all dev-tooling-only (drizzle-kit → bundled esbuild dev server
      GHSA-67mh-4wv8-2f99; next → vendored postcss GHSA-qx2v-qp2m-jg93). Zero
      high/critical; no production runtime exposure. Recheck each release.
- [ ] 📋 CI: dependency scanning (Dependabot/`npm audit`) on every PR
- [x] ✅ Lockfile committed; no postinstall-script surprises (reviewed on add)

## 10. Data protection & continuity
- [x] ✅ Backup plan: prod Postgres = Supabase PITR/daily snapshots; documented restore steps in README (Ph1 doc, Ph2 rehearsal)
- [x] ✅ Data retention plan: audit logs retained ≥ 1 year; analytics events raw 90 days
      then aggregate (documented; enforcement job Ph3)
- [x] ✅ Secure file handling: no user file uploads in Ph1 (image/asset uploads Ph2 get
      type/size validation + object storage, never local disk)

## 11. Pre-production gate (must all be ✅ before real traffic)
- [x] `npm run build` + typecheck + lint clean (verified 2026-07-10)
- [x] `npm audit` — zero high/critical (6 moderate dev-only, see §9)
- [ ] Permission review: walk the RBAC matrix per route/service
- [ ] Rotate all dev-era secrets; set prod `AUTH_SECRET`, `CREDENTIALS_ENCRYPTION_KEY`
- [ ] Rate limiting backed by shared store if >1 instance
- [ ] RLS policies applied on Supabase
- [ ] Slack/Shopify webhook secrets set + verified end-to-end
- [ ] Error monitoring wired (e.g. Sentry) ⚠️ pick provider
- [ ] Deployment + rollback checklist rehearsed (README)
