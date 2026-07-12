# Trial Access Rules — AdvertsAI

Backend enforcement is authoritative: `requireActiveOrgAccess(orgId)`
(`src/server/services/access`) runs **inside the service layer** at every
high-value execution point. Disabled buttons are UX only; direct API/server
action calls hit the same gate.

## During an active trial (TRIAL_ACTIVE / TRIAL_EXPIRING)

Everything works — the full platform under existing role permissions:
generation, approvals (dashboard + Slack), design queue, Shopify sync +
publishing, Figma handoff, experiments, competitors, research, analytics,
teams, PWA/mobile. No artificial limits.

## After expiration (TRIAL_EXPIRED) or suspension (SUSPENDED)

**Blocked (server-side), by enforcement point:**

| Area | Functions gated |
|---|---|
| AI generation | `generateDraft`, `regenerateDraft` |
| Review pipeline | `sendDraftForReview`, `decideDraftFromDashboard`, `decideDraftFromSlack` (Slack webhook path included), `transitionDraft` (design queue, archive, all status moves) |
| Publishing | `createDraftPage`, `publishPage`, `unpublishPage`, `applyWinnerToPage` |
| Shopify | `syncBrandProducts` |
| Figma/design | `sendHandoffToFigma` |
| Experiments | create / start / stop / declare winner / update settings |
| Research | `captureCompetitorPage`, `savePastedPageText`, `analyzeSnapshot`, `monitorBrandCompetitors`, training-item create/update/import |
| Workspace data | brand create/update/archive, product-node create/update/archive, claim create/archive, ad-metrics import |
| Integrations | `upsertIntegration` (credential *writes*; stored credentials remain untouched and readable by the system) |
| Team growth | `createInvitation` |
| Analytics ingest | `ingestEvent` (public tracking-key endpoint stops accepting new events) |
| Automation | jobs sweep skips the org (no experiment evaluation / competitor monitoring) |

**Still available (read-only preservation):**

- Login/logout, session handling, account recovery paths
- Every dashboard page renders: drafts, versions, approvals history,
  analytics, experiments results, research library, audit logs
- Profile updates (display name), viewing workspace settings
- Trial status card + **Request Full Access** (works while expired — required
  for the sales flow), member role changes for existing members
- Tokenized public preview pages remain viewable (already-shared content)

**Never touched by expiration:** data of any kind, integration credentials,
OAuth/webhook configuration, audit history. Nothing is deleted or disabled at
the provider level — Anthropic/Slack/Shopify/Figma configuration survives the
entire trial lifecycle.

## After full-access activation (FULL_ACCESS)

The same gate returns "allowed" on the next request — every blocked feature
works instantly, integrations included, with no reconnection or migration.

## Error surface

Blocked calls throw a 403 `ForbiddenError` with a human message, e.g.:

> Your 14-day free trial ended on July 11, 2026. Your data is preserved and
> read-only. Use "Request Full Access" in Settings to continue.

Server actions render it in the standard form alert; API callers receive
`{ error: <message> }` with status 403.
