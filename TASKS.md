# TASKS.md — Build Task Tracker

> Working checklist, updated as the build progresses. `[x]` done · `[~]` in progress · `[ ]` todo.
> Phases per PROJECT_PLAN.md. **Phase 1 MVP: complete** (2026-07-10) — see
> "Definition of Done" verification at the bottom.

## Phase 0 — Planning & scaffold
- [x] Read MASTER_PROMPT.md, inspect project folder (empty greenfield)
- [x] PROJECT_PLAN.md / ARCHITECTURE.md / DATABASE_SCHEMA.md / SECURITY_CHECKLIST.md / TASKS.md
- [x] Scaffold Next.js + TypeScript + Tailwind (App Router, src dir)
- [x] Tooling: Drizzle + drizzle-kit, Zod, Auth.js v5, @anthropic-ai/sdk, @slack/web-api, bcryptjs
- [x] `.env.example`, git init, clean commit history

## Phase 1 — MVP foundation ✅

### M1 Database
- [x] Drizzle schema: organizations, users, memberships, invitations
- [x] Drizzle schema: brands, product_nodes, claims
- [x] Drizzle schema: advertorial_drafts, draft_versions, approvals
- [x] Drizzle schema: audit_logs, integration_settings, analytics_events
- [x] DB client (PGlite dev / node-postgres prod switch, lazy init), migrate + seed scripts
- [x] Seed: demo org, admin + reviewer users, LifePro brand, Dumbbells node, starter claims

### M2 Auth & RBAC
- [x] Auth.js config (credentials + bcrypt-12), register/login/logout pages
- [x] Session carries userId/orgId/role; token_version invalidation (≤5 min propagation)
- [x] Permission matrix (8 roles, 17 permissions) + `requirePermission()`
- [x] Middleware: session gate + security headers/CSP
- [x] Invitations (hashed one-time tokens, accept flow) + team management UI
- [x] Rate limiting on auth + generation + mutations + ingest

### M3 Dashboard shell
- [x] Sidebar (all Module-12 sections), topbar, org/user menu, role-gated admin group
- [x] Premium light UI (deep blue/graphite/cyan); honest placeholders for Ph2+ sections
- [x] Error boundaries + overview with live stats

### M4 Brand domain
- [x] Brands / product nodes / claims library CRUD with org scoping + audit logging
- [x] Compliance-rule changes independently audit-logged
- [x] Claims: approved requires substantiation; sensitive categories force high/critical risk
- [x] Compliance view: restricted claims + flagged drafts

### M5 AI generation engine
- [x] `AdvertorialContent` Zod schema; structured outputs via `messages.parse`
- [x] Prompt builder v1 (voice, compliance rules, node intelligence, approved claims by id)
- [x] Anthropic adapter (org key or env fallback), refusal/truncation handling, repair retry
- [x] Deterministic compliance post-scan → compliance_flags
- [x] Generator UI; draft + version persisted with token usage; regeneration w/ reason

### M6 Drafts & versions
- [x] Draft list w/ status filters; detail w/ structured preview, versions, flags, history
- [x] State machine + per-status transition permissions (no publish path without approval)

### M7 Slack approval loop
- [x] Block Kit review message (buttons, compliance warnings, high-risk confirm dialog)
- [x] `/api/webhooks/slack/interactive` + HMAC signature verification (verified: 401 unsigned)
- [x] Reject/revise modal feedback capture; message updated in place with outcome
- [x] Dashboard Approvals fallback (works with Slack unconfigured)
- [x] Approvals rows + audit logs + `approval_submitted` analytics event per decision

### M8 Governance & platform
- [x] Design queue lanes with role-gated transitions
- [x] Audit log viewer (admin, action-prefix filters)
- [x] Integrations page: AES-256-GCM credentials, hints, env-fallback badges
- [x] Analytics: event schema, tracking keys, public track endpoint, 30-day summary
- [x] Settings: profile, org, team

### M9 Hardening & DX
- [x] Security headers/CSP; `/api/health`
- [x] README: setup, Slack setup, deploy, rollback checklist
- [x] `npm run build` + lint + typecheck clean; `npm audit` reviewed (see SECURITY_CHECKLIST §9)
- [x] End-to-end Definition-of-Done walkthrough (see below)
- [x] SECURITY_CHECKLIST statuses updated honestly

### Definition of Done — verified 2026-07-10
Walked in-browser on seeded data: login → brand (LifePro) → node (Dumbbells) →
draft (labeled test insert; live Claude call pending an `ANTHROPIC_API_KEY`) →
send for review (Slack-unconfigured fallback message shown) → dashboard approval →
design queue transitions (approved → approved_for_design → sent_to_design available)
→ audit trail (`draft.sent_for_review`, `draft.approved`, `draft.status_changed`) →
analytics (`approval_submitted` + public ingest accept/reject cases) → health check.
Fixed during verification: approvals form decision-race bug; lazy DB init for build workers.

**Outstanding for a fully live run:** set `ANTHROPIC_API_KEY` (or org key in
Integrations) and generate a real LifePro Dumbbells draft; configure Slack to
exercise the button/modal path end-to-end.

## Phase 2 — Research, ingestion, handoff, previews ✅ (built 2026-07-10)

### P2-M1 Schema
- [x] training_items (Module 5), competitor_snapshots, jobs, shopify_products cache
- [x] share_token on drafts (tokenized public previews); migration 0002

### P2-M2 Jobs
- [x] Queue-shaped execution: enqueue/claim/retry with backoff, handler registry
- [x] /api/jobs/run (admin session or CRON_SECRET bearer) for external schedulers

### P2-M3 Shopify ingestion (Module 4A)
- [x] Admin REST adapter (retry, pagination, 401/429 handling) using encrypted org creds
- [x] Product sync → cache table; brand-detail section with sync button + product list
- [x] Assets API investigation: REST Asset restricted for public apps → Phase 3 uses
      GraphQL themeFilesUpsert via custom app (documented in adapter)

### P2-M4 Competitor ingestion (Module 4C)
- [x] Page fetch (timeout/size caps, SSRF guard), readable-text extraction
- [x] Bot-block detection → manual-paste fallback (verified: Wikipedia blocked → manual)
- [x] Claude structured analysis: hooks/headlines/CTAs/claims/offer/flow/proof/compliance
- [x] Competitors page: capture form, status table, snapshot detail with analysis view

### P2-M5 Research library + prompt v2 (Module 5)
- [x] Training items CRUD: candidate→approved/rejected/archived, human-only performance
      scores, feedback, compliance notes; import-from-analysis (one click)
- [x] Prompt v2: approved items injected as <winning_examples> (competitor items marked
      reference-only); injected ids recorded on the version's generation_inputs

### P2-M6 Design handoff package (Module 8)
- [x] Package builder: section export, wireframe metadata, CTA hierarchy, image prompts,
      asset requirements, compliance callouts; JSON (Figma-MCP-ready) + Markdown downloads
- [x] Buttons on draft detail (post-approval statuses) + design queue rows

### P2-M7 Preview pages
- [x] Public /preview/[token] — editorial advertorial render, honest DRAFT banner,
      image-prompt placeholders, inactive CTA placeholders, noindex
- [x] Share token minted on send-for-review; link in Slack message + draft sidebar
- [x] Analytics instrumentation: advertorial_view, scroll_25–100, cta_click via org key

### P2-M8 Verification (2026-07-10)
Build/typecheck/lint clean (30 routes). Browser-verified: preview public + 404 on bad
token; handoff md/json downloads (auth-gated); research create→approve; competitor
fetch happy path (IANA, 1,271 chars), blocked→manual-paste path (Wikipedia), and
network-failure path (httpbin); Shopify section unconfigured state; all new actions
in the audit trail. Test artifacts removed after verification.
**Needs real credentials to exercise live:** Shopify product sync (store + Admin
token), competitor analysis + generation with winning examples (ANTHROPIC_API_KEY).

## Phase 2 leftovers (small, tracked)
- [ ] Jobs observability UI (table exists; list view for admins)
- [ ] Preview page for a *specific* version (currently latest)
- [ ] Worker process deployment guide for true async jobs (drain loop exists)

## Phase 3 (queued)
Shopify draft pages · Figma MCP · analytics build-out/OpenPanel decision (AGPL —
separate service only) · experiments/variants · performance dashboards

## Phase 4 (queued)
Auto publishing + rollback · A/B automation · winner detection · learning loop ·
multi-brand scale · Meta/Google/Foreplay integrations · agentic competitor monitoring
