# Super Admin Trial Guide — AdvertsAI

## Who is the platform super admin?

Platform authority comes from the **`PLATFORM_ADMIN_EMAILS`** environment
variable (comma-separated email allowlist), *not* from any org role. Reason:
in AdvertsAI every self-registered workspace owner holds the org-level
`super_admin` role — if that role controlled trials, customers could extend or
activate their own workspaces. The env allowlist cannot be granted, escalated,
or edited from the application; changing it requires access to the hosting
environment (Vercel env vars) and a redeploy.

Org-level roles are unchanged: workspace owners keep every in-workspace power
but see nothing of the platform admin area (visiting `/admin` returns 404).

## The admin area — `/admin` ("Client Trials" in the sidebar)

Visible only to platform admins. It shows every organization with:

- access state badge (trial active / expiring / expired / full access / suspended)
- days remaining, trial start → end dates (UTC), member count
- external payment reference (when set), suspension reason (when suspended)
- filter chips with live counts: all · trial active · expiring · expired ·
  full access · suspended

### Extend a trial
Manage access → **Extend trial**: days (1–90) + required reason. Extension is
added to the current end date (or to *now* when already expired — extending an
expired trial reactivates it). Milestone notifications are reset so the new
window re-notifies. Audit: `trial.extended` (with from/to and reason).

### Set a custom end date
Manage access → **Custom end date**: any date up to 2 years out (a past date
force-expires — useful for controlled cutoffs) + required reason.
Audit: `trial.end_date_set`.

### Activate full access (after external payment)
Manage access → **Activate full access**: optional safe payment/invoice
reference (never card data), optional internal note, and a required
confirmation checkbox. Effects: instant `FULL_ACCESS`, open request
auto-completed, `full_access_activated` notification recorded, audit
`access.full_access_activated`. Idempotent — activating an already-active org
changes nothing and reports it.

### Suspend / restore
**Suspend** (required reason) blocks all restricted actions immediately while
preserving every byte of data; audit `access.suspended`. **Restore** returns
the org to full access if it was ever activated, otherwise to its (unchanged)
trial window; audit `access.restored`.

### Full-access requests
Open requests from customers appear in the "Full-access requests" card with
org, requester email, note, and date. Activating the org completes its request
automatically.

### Audit review
The "Trial & access audit log" card lists the latest 100 `trial.*` /
`access.*` events across all organizations (actor, org, timestamp). The same
events also live in each org's own Audit Logs page.

## Setup

1. Set `PLATFORM_ADMIN_EMAILS=you@yourdomain.com` (comma-separate for more).
2. Redeploy. Sign in with that account → the **Platform → Client Trials** nav
   item and `/admin` become available.

Platform admins are never blocked by their own org's trial state when using
the admin area.
