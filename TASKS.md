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

## Phase 2 (queued)
Shopify ingestion · competitor ingestion + scraping fallback · research library ·
Figma handoff package · training set (Module 5 tables) · preview pages · queue workers

## Phase 3 (queued)
Shopify draft pages · Figma MCP · analytics build-out/OpenPanel decision (AGPL —
separate service only) · experiments/variants · performance dashboards

## Phase 4 (queued)
Auto publishing + rollback · A/B automation · winner detection · learning loop ·
multi-brand scale · Meta/Google/Foreplay integrations · agentic competitor monitoring
