# Trial System — AdvertsAI

Commercial model: **14-day free trial → payment handled OUTSIDE AdvertsAI →
platform super admin manually activates full access.** There is no Stripe, no
subscriptions, no in-app checkout, no payment webhooks anywhere in the product.

## Trial start event

**Organization creation** (`registerUserWithOrg`). The trial window is written
on the org row in the same transaction that creates the workspace, and a
`trial.started` audit entry + `trial_started` notification record are created.
Logging in never starts or restarts a trial. Invited members join the org's
existing trial — the trial is **organization-based**, one per org, stored on
the `organizations` row itself (structurally unique).

Organizations that existed before this feature were backfilled by migration
`0005`: trial window = `created_at` → `created_at + 14 days`.

## Duration & time handling

- `TRIAL_DURATION_DAYS = 14` calendar days (`src/shared/access.ts`).
- All timestamps stored/compared in **UTC** (`timestamptz`); every access
  decision uses `new Date()` on the server. Client countdowns are display-only
  — the banner is server-rendered and the write gate re-computes on every call.

## States

Stored `access_status`: `trial | full_access | suspended`.
Derived display state (`deriveAccess` in `src/server/services/access`):

| State | Meaning |
|---|---|
| `TRIAL_ACTIVE` | trial, > 3 days remaining |
| `TRIAL_EXPIRING` | trial, ≤ 3 days remaining (≤ 1 day renders as the most urgent notice) |
| `TRIAL_EXPIRED` | trial, `now ≥ trial_ends_at` — derived from the timestamp, so expiry applies even if nobody opens the app and independent of the scheduler |
| `FULL_ACCESS` | manually activated after external payment |
| `SUSPENDED` | platform admin suspended the org |

One server-side source of truth: `getOrgAccess(orgId)`; UI components never
compute access themselves.

## Access behavior

- **During the trial** every feature works, governed only by the existing RBAC
  matrix. No artificial trial limits.
- **While expiring** nothing is blocked — only notices escalate.
- **After expiration** the workspace becomes **read-only**: login, browsing,
  drafts/analytics viewing, profile updates, and "Request Full Access" keep
  working; all high-value writes are blocked server-side (see
  TRIAL_ACCESS_RULES.md for the exact list). **No data is deleted** —
  organizations, users, brands, nodes, drafts, approvals, analytics, audit
  logs, settings, and **integration credentials** are all preserved;
  expiration never touches Anthropic/Slack/Shopify/Figma configuration.
- **After activation** (`activateFullAccess`) every feature is restored
  immediately — same request-time gate flips open, no reconnection of
  integrations, no data reset. Activation is idempotent and audited with the
  activating admin, timestamp, and a safe external payment reference.

## Full-access activation flow

```
client requests full access (Settings → Plan & access)
→ payment completed outside AdvertsAI
→ platform admin verifies payment
→ /admin → Activate full access (confirm + payment ref + note)
→ org switches to FULL_ACCESS instantly; open request auto-completes
```

## Key files

| Concern | Location |
|---|---|
| Shared constants/types | `src/shared/access.ts` |
| Access resolver + trial services | `src/server/services/access/index.ts` |
| Platform admin identity | `src/server/auth/platformAdmin.ts` (`PLATFORM_ADMIN_EMAILS`) |
| Schema (org columns + tables) | `src/server/db/schema/identity.ts`, `src/server/db/schema/access.ts`, migration `drizzle/0005_*.sql` |
| Scheduler | `src/app/api/jobs/run/route.ts` + `vercel.json` cron |
| Banner / settings card / admin UI | `src/components/dashboard/trial-banner.tsx`, `src/app/(dashboard)/settings/*`, `src/app/(dashboard)/admin/*` |
