# Trial Security Review — AdvertsAI

Reviewed 2026-07-13 against the local build (verified E2E in the browser +
scheduler over HTTP). Tier-3 posture (RBAC, multi-tenant isolation, audit,
rate limits, encrypted credentials) is unchanged; the trial system adds gates,
it removes nothing.

## Authorization model

- **Platform authority ≠ org authority.** Trial management requires the
  caller's email to be in `PLATFORM_ADMIN_EMAILS` (server env). Org-level
  `super_admin` (which every self-registered customer holds in their own org)
  has zero trial powers — verified: org owner hitting `/admin` gets 404, and
  every management service (`extendTrial`, `setTrialEndDate`,
  `activateFullAccess`, `suspendOrg`, `restoreOrg`, `listOrgAccess`, …) calls
  `assertPlatformAdmin` first. There is **no code path that writes** platform
  adminship — it cannot be self-assigned, escalated, or granted in-app.
- Customers therefore cannot extend their own trial or activate their own
  full access (verified in the permission chain, not just the UI).

## Enforcement integrity

- Access is computed server-side from UTC `timestamptz` columns on every
  gated call. Client state, cookies, or a frozen tab change nothing; the
  browser only ever *displays* the countdown.
- Expiration is a timestamp comparison, not a scheduled flag flip — the trial
  expires even if the app is never opened and even if the cron never runs.
- Gates live in the **service layer**, below server actions and API routes,
  covering: generation, review pipeline incl. the Slack webhook decision path,
  publishing, Shopify sync, Figma, experiments, research/competitors,
  workspace writes, invitations, integration credential writes, the public
  analytics-ingest endpoint, and the background job sweep. Verified live:
  brand creation blocked while expired and while suspended; restored instantly
  after activation.
- Fail-closed: a trial org missing `trial_ends_at` (impossible via normal
  flows) is treated as expired and logged.

## Multi-tenant isolation

- `getOrgAccess` reads only the caller's `ctx.orgId`; org users cannot query
  another org's trial. Cross-org visibility exists only behind
  `assertPlatformAdmin`. Admin mutations are audited **into the target org's
  audit trail** with the acting admin's identity — customers can see what was
  done to their workspace, but only theirs.

## Scheduler security

- `/api/jobs/run` requires `Authorization: Bearer $CRON_SECRET` (or an
  authenticated org-admin session). Verified: no secret → 401, wrong secret →
  401. The middleware exemption added for external schedulers exposes only
  this route, which re-authenticates internally.
- Milestone processing is idempotent at the database level
  (`UNIQUE(org_id, type, channel)` + `ON CONFLICT DO NOTHING`) — replaying the
  endpoint cannot duplicate notifications (verified with repeated runs).
- Per-org failures are isolated, logged without sensitive data, and recorded
  as failed rows.

## Abuse cases considered

| Attempt | Outcome |
|---|---|
| Change trial dates from the browser | impossible — no client-writable path; admin actions validate (1–90 days, ≤ 2y custom date, required reason) and audit |
| Call restricted APIs after expiry | 403 from the service-layer gate (verified) |
| Assign platform admin from a normal account | no write path exists; env-managed only |
| Activate full access without platform admin | `assertPlatformAdmin` throws |
| Read another org's trial data | org-scoped queries; admin list gated |
| Duplicate notification sends | DB unique constraint (verified) |
| Bypass via client-side state | banner/UI are presentation only |
| Recreate records to reuse a trial | the trial lives on the org row (one per org, no recreatable trial entity). A user *can* register a brand-new workspace for a fresh trial — inherent to the deliberately open registration, accepted and documented |

## Data protection

- Payment references are free-text external references (invoice numbers);
  the UI and docs instruct never to store card data. No payment processing,
  card fields, or webhooks exist.
- Audit metadata stores reasons/references truncated and never logs API keys,
  OAuth tokens, or integration secrets (existing audit conventions).
- Suspension/expiration never mutate integration credentials — verified by
  design: no code path in the access service touches `integration_settings`.

## Findings & fixes during this review

1. **Pre-existing bug:** the auth middleware redirected unauthenticated
   `/api/jobs/run` calls to `/login`, so an external scheduler (Vercel Cron)
   could never have reached the jobs runner. Fixed by adding the route to the
   middleware's public list; the route's own bearer/session auth is the gate
   (verified 401s). This also fixes Phase-4 automation scheduling generally.
2. No other security defects found.
