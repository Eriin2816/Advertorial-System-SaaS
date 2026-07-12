# Trial Notification System — AdvertsAI

## Milestones

| Type | When |
|---|---|
| `trial_started` | at organization creation |
| `trial_7_days` | ≤ 7 days remaining |
| `trial_3_days` | ≤ 3 days remaining |
| `trial_1_day` | ≤ 1 day remaining |
| `trial_expired` | `now ≥ trial_ends_at` |
| `full_access_activated` | at manual activation |

## In-app surfaces

- **Layout banner** (`trial-banner.tsx`, server-rendered on every dashboard
  page): calm info strip during the trial → amber at ≤ 3 days → red at ≤ 1 day
  → red persistent notice when expired/suspended. Includes days remaining,
  exact end date (UTC), and a **Request Full Access** action. Deliberately not
  dismissible, so the ≤ 1-day and expired notices can never be hidden.
- **Settings → Plan & access card**: state badge, start/end dates, days
  remaining, read-only explanation after expiry, request form / request status.
- The banner reflects live server state, so notices appear even if the
  scheduler hasn't run — the scheduler exists for the durable notification
  *records* (and future email), not for enforcement.

## Scheduler

Reuses the existing jobs runner — **no second scheduler was added**:

- Route: `GET|POST /api/jobs/run` (`src/app/api/jobs/run/route.ts`).
- Auth: `Authorization: Bearer $CRON_SECRET` (or an org-admin session).
  Missing/wrong secret → 401.
- `vercel.json` schedules it daily at 06:00 UTC; Vercel Cron sends GET and
  attaches the `CRON_SECRET` bearer header automatically when that env var
  exists.
- Order of work per run: `processTrialMilestones()` → Phase-4 sweep
  (experiments/monitoring — now skips orgs without active access) → job drain.

## Idempotency

`trial_notifications` has **`UNIQUE(org_id, type, channel)`**; the processor
inserts with `ON CONFLICT DO NOTHING`. Running the scheduler any number of
times can never produce a duplicate milestone (verified: run 1 recorded 1,
runs 2–3 recorded 0). Extending a trial or setting a new end date deletes the
window-specific milestone rows (`trial_7_days`/`3`/`1`/`expired`) so the new
window notifies again — still exactly once per window.

Failures are caught per-org (one org's error can't break the sweep), recorded
as `status="failed"` with the error message, and naturally retried on the next
run because the unique row only exists once a successful insert lands.

## Email — deferred by design

The project has **no email provider** (no Resend/SendGrid/SES/SMTP dependency
or credentials), so per the spec no provider was added and no email is sent.
The seam is prepared in `src/server/services/notifications/email.ts`
(`sendTrialEmail`, `EMAIL_ENABLED=false`): when a provider is chosen, implement
that one function and record an `"email"`-channel notification row per
milestone — the existing unique constraint makes email delivery idempotent the
same way. Until then the function honestly reports `sent: false`.

## Slack

Client Slack workspaces are **not** used for trial notices (spec rule); the
Slack integration remains dedicated to the approval workflow.
