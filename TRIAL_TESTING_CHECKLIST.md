# Trial Testing Checklist — AdvertsAI

## Automated / verified locally (2026-07-13, PGlite + dev server + prod build)

Static gates:
- ✅ `npm run typecheck` — clean
- ✅ `npm run lint` — clean
- ✅ `npm run build` — production build passes (`/admin` registered)
- ✅ Migration `0005` applied locally; backfill gave existing orgs a
  `created_at + 14d` window

Trial lifecycle (browser E2E against the real app):
- ✅ New registration → org created **with** 14-day trial (banner: "14 days
  remaining · ends July 26, 2026"), `trial.started` audited, `trial_started`
  notification recorded
- ✅ Banner math correct for backfilled org (12 days remaining on a Jul 10 org
  checked Jul 13, UTC ceil)
- ✅ Custom end date (past) → state flips to TRIAL_EXPIRED everywhere at once
  (banner, admin filters, badge), `trial.end_date_set` audited
- ✅ Expired: brand creation **rejected server-side** with the trial-expired
  message; pages still render read-only; Settings shows preserved-data notice
- ✅ Request Full Access works while expired; card shows request status;
  request appears in `/admin`
- ✅ Activate full access (confirm + payment ref) → banner disappears, badge
  `full access`, open request auto-completed, `access.full_access_activated`
  audited, **writes restored instantly** (brand create succeeded)
- ✅ Suspend → banner + write blocked with suspension message,
  `access.suspended` audited; platform admin area still usable
- ✅ Restore → returns to full access (activation remembered),
  `access.restored` audited
- ✅ Extend trial (+7 days on a fresh 14-day org → 21d remaining,
  "ends Aug 2, 2026"), `trial.extended` audited

Scheduler:
- ✅ POST run 1: `{"trials":{"checked":1,"recorded":1}}` (trial_expired
  milestone recorded)
- ✅ POST run 2 + GET run 3: `recorded: 0` — **idempotent** (DB unique
  constraint)
- ✅ GET path works (Vercel Cron shape); no secret → 401; wrong secret → 401
- ✅ Sweep skips orgs without active access (no monitors enqueued for the
  expired org)

Authorization:
- ✅ Non-platform-admin (org member) at `/admin` → 404 (existence hidden)
- ✅ Non-org-manage member sees "Ask a workspace admin" instead of the request
  form
- ✅ Platform nav group visible only to the allowlisted email

Regression (active trial / full access):
- ✅ Login/logout, dashboard, drafts, approvals pages render and function
- ✅ Approvals E2E flow (approve with note) previously verified; write path
  re-exercised via brand create/restore cycle
- ✅ Existing integrations code untouched (enforcement wraps service entry
  points only); credentials schema unmodified

## Manual tests still required (need live credentials / real devices)

- ☐ Anthropic generation during an active trial and blocked-after-expiry on
  production (needs `ANTHROPIC_API_KEY`)
- ☐ Slack approval buttons blocked for an expired org (needs a configured
  Slack workspace; the gate on `decideDraftFromSlack` is code-verified)
- ☐ Shopify sync/publish blocked after expiry and working after activation
  (needs store + Admin token)
- ☐ Figma handoff same (needs Figma PAT)
- ☐ Vercel Cron firing in production (after deploy: check
  `trial_notifications` rows and Vercel cron logs next 06:00 UTC)
- ☐ Real-device mobile pass of the banner and `/admin` (emulated viewport
  verified previously for the app shell)

## How to re-run the E2E locally

1. `PLATFORM_ADMIN_EMAILS=admin@lab.local` and `CRON_SECRET=<x>` in `.env.local`
2. `npm run dev`; register a throwaway org → banner shows 14 days
3. As `admin@lab.local` → `/admin`: set past end date → verify blocks; extend;
   activate; suspend; restore
4. `curl -X POST -H "Authorization: Bearer <x>" localhost:3000/api/jobs/run`
   twice → second run records 0
