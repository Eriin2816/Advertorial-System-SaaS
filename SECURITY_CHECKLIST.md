# SECURITY_CHECKLIST.md — Tier 3 Production Security

> Living checklist. Every item maps to an implementation location. Status legend:
> ✅ implemented · 🔨 in progress · 📋 planned (with phase) · ⚠️ needs decision before prod

## 1. Authentication & sessions
- [ ] 🔨 Auth.js v5, credentials provider, bcrypt(12) password hashing — `src/server/auth/`
- [ ] 🔨 JWT sessions: HttpOnly, Secure (prod), SameSite=Lax cookies (Auth.js defaults)
- [ ] 🔨 `AUTH_SECRET` ≥ 32 bytes, env-only
- [ ] 🔨 `token_version` on users — role/permission changes invalidate stale JWTs
- [ ] 🔨 Password policy: min 10 chars, checked server-side with Zod
- [ ] 📋 (Ph2) OAuth providers, MFA option, password reset via email tokens

## 2. Multi-tenant isolation & authorization
- [ ] 🔨 Every tenant table carries `org_id`; **every** service function takes an
      authenticated `ctx` and scopes queries by `ctx.orgId`
- [ ] 🔨 RBAC permission matrix — `src/server/auth/permissions.ts`; services call
      `requirePermission()` before any mutation; UI hides what the role can't do
      (UI hiding is convenience, server checks are authoritative)
- [ ] 🔨 Org-level authorization on every route: middleware session gate + per-service org check
- [ ] 📋 (at Supabase migration) Postgres RLS policies as defense-in-depth — `drizzle/rls/`

## 3. API & transport protection
- [ ] 🔨 All dashboard routes & API routes behind session middleware (`src/middleware.ts`)
- [ ] 🔨 Security headers: CSP, X-Frame-Options DENY, X-Content-Type-Options nosniff,
      Referrer-Policy, Permissions-Policy — `next.config.ts` + middleware
- [ ] 🔨 CSRF: Auth.js built-in CSRF for auth routes; mutations via server actions
      (Next.js origin-checks server actions) + SameSite=Lax; non-action API mutations
      require same-origin check
- [ ] 🔨 Rate limiting (in-memory token bucket per IP+route for MVP) on login, register,
      generation, analytics ingest — `src/server/lib/rateLimit.ts`
      ⚠️ prod multi-instance: replace with Redis/Upstash before scaling horizontally
- [ ] 🔨 Encryption in transit: TLS terminated by platform (Vercel/Supabase enforce HTTPS)

## 4. Input & output validation
- [ ] 🔨 Zod schemas validate **every** external input: forms, server actions, API
      bodies, webhook payloads, analytics events (size-capped) — `src/shared/schemas/`
- [ ] 🔨 SQL injection: Drizzle parameterized queries only; no string-built SQL
- [ ] 🔨 XSS: React auto-escaping; **no `dangerouslySetInnerHTML` for AI output** —
      markdown preview rendered through a sanitizing renderer; AI JSON validated by
      schema before storage
- [ ] 🔨 AI output validation: strict Zod parse + one repair retry; hard-fail surfaced;
      restricted-claim / sensitive-category post-scan writes `compliance_flags`

## 5. Webhooks
- [ ] 🔨 Slack: `x-slack-signature` HMAC-SHA256 verification + 5-min timestamp window,
      constant-time compare — `src/server/integrations/slack/verify.ts`
- [ ] 📋 (Ph2) Shopify webhook HMAC verification (`X-Shopify-Hmac-Sha256`)

## 6. Secrets & credentials
- [ ] 🔨 No secrets in repo: `.env*` git-ignored; `.env.example` documents every var
- [ ] 🔨 No secrets in frontend: only `NEXT_PUBLIC_`-prefixed non-sensitive vars reach the client
- [ ] 🔨 Org integration credentials: AES-256-GCM at rest (`CREDENTIALS_ENCRYPTION_KEY`),
      decrypted server-side at call time, UI shows hint (last 4) only
- [ ] 🔨 Least-privilege API scopes documented per integration (Slack: `chat:write`;
      Shopify Ph2: read-only until publishing phase)
- [ ] 🔨 Encryption at rest for DB: provided by Supabase/managed Postgres in prod

## 7. Audit & observability
- [ ] 🔨 Append-only `audit_logs`; helper `audit(ctx, action, entity, metadata)`
- [ ] 🔨 Sensitive actions logged: invitations, role changes, credential changes, copy
      approval/rejection, publish events, compliance rule changes, experiment launch,
      analytics key creation
- [ ] 🔨 Structured JSON error logging server-side; user-safe error messages client-side
      (no stack traces / internals leak)
- [ ] 🔨 Health endpoint `/api/health` (DB reachability + integration config status;
      no secrets in response)

## 8. Application safety rules (product-level)
- [ ] 🔨 State machine forbids publish without human approval — no bypass path
- [ ] 🔨 Sensitive claim categories (medical/clinical/financial/weight-loss/legal)
      force `high/critical` risk + explicit approval flag in Slack message
- [ ] 🔨 AI never receives restricted claims as usable copy input; approved claims only
- [ ] 🔨 Missing data → `MISSING — requires human input` placeholder, never invented

## 9. Dependencies & supply chain
- [ ] 🔨 `npm audit` clean at each milestone (record exceptions here)
- [ ] 📋 CI: dependency scanning (Dependabot/`npm audit`) on every PR
- [ ] 🔨 Lockfile committed; no postinstall-script surprises (reviewed on add)

## 10. Data protection & continuity
- [ ] 🔨 Backup plan: prod Postgres = Supabase PITR/daily snapshots; documented restore steps in README (Ph1 doc, Ph2 rehearsal)
- [ ] 🔨 Data retention plan: audit logs retained ≥ 1 year; analytics events raw 90 days
      then aggregate (documented; enforcement job Ph3)
- [ ] 🔨 Secure file handling: no user file uploads in Ph1 (image/asset uploads Ph2 get
      type/size validation + object storage, never local disk)

## 11. Pre-production gate (must all be ✅ before real traffic)
- [ ] `npm run build` + typecheck + lint clean
- [ ] `npm audit` — zero high/critical
- [ ] Permission review: walk the RBAC matrix per route/service
- [ ] Rotate all dev-era secrets; set prod `AUTH_SECRET`, `CREDENTIALS_ENCRYPTION_KEY`
- [ ] Rate limiting backed by shared store if >1 instance
- [ ] RLS policies applied on Supabase
- [ ] Slack/Shopify webhook secrets set + verified end-to-end
- [ ] Error monitoring wired (e.g. Sentry) ⚠️ pick provider
- [ ] Deployment + rollback checklist rehearsed (README)
