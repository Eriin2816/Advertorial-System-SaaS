# TASKS.md — Build Task Tracker

> Working checklist, updated as the build progresses. `[x]` done · `[~]` in progress · `[ ]` todo.
> Phases per PROJECT_PLAN.md. Phase 1 = current MVP scope.

## Phase 0 — Planning & scaffold
- [x] Read MASTER_PROMPT.md, inspect project folder (empty greenfield)
- [x] PROJECT_PLAN.md / ARCHITECTURE.md / DATABASE_SCHEMA.md / SECURITY_CHECKLIST.md / TASKS.md
- [~] Scaffold Next.js + TypeScript + Tailwind (App Router, src dir)
- [ ] Tooling: Drizzle + drizzle-kit, Zod, Auth.js v5, @anthropic-ai/sdk, @slack/web-api, bcryptjs
- [ ] `.env.example`, git init, base commit

## Phase 1 — MVP foundation

### M1 Database
- [ ] Drizzle schema: organizations, users, memberships, invitations
- [ ] Drizzle schema: brands, product_nodes, claims
- [ ] Drizzle schema: advertorial_drafts, draft_versions, approvals
- [ ] Drizzle schema: audit_logs, integration_settings, analytics_events
- [ ] DB client (PGlite dev / node-postgres prod switch), migrate + seed scripts
- [ ] Seed: demo org, admin user, LifePro brand, Dumbbells node, starter claims (approved + restricted)

### M2 Auth & RBAC
- [ ] Auth.js config (credentials + bcrypt), register/login/logout pages
- [ ] Session carries userId/orgId/role; token_version refresh
- [ ] Permission matrix + `requirePermission()` helper
- [ ] Middleware: session gate + security headers
- [ ] Invitations (create, accept via tokened link) + team management UI
- [ ] Rate limiting on auth + generation routes

### M3 Dashboard shell
- [ ] Layout: sidebar (all Module-12 sections), topbar, org/user menu
- [ ] Premium light UI, deep blue/graphite/cyan accents; empty/placeholder states for Ph2+ sections
- [ ] Error boundaries + loading states

### M4 Brand domain
- [ ] Brands: list/create/edit/archive (voice, compliance rules, personas, competitors)
- [ ] Product nodes: list/create/edit under brand (product data, objections, proof, angles, offers)
- [ ] Claims library: approved/restricted CRUD, category + risk levels, substantiation
- [ ] Audit logging on all mutations

### M5 AI generation engine
- [ ] `AdvertorialContent` Zod schema (shared)
- [ ] Prompt builder v1 (brand voice, node data, approved claims only, flow template, persona, tone, length, funnel stage, traffic source, objective)
- [ ] Anthropic adapter with retry/backoff; usage capture
- [ ] Zod validation + 1 repair retry; hard-fail surfaced
- [ ] Compliance post-scan: restricted claims + sensitive lexicon ⇒ compliance_flags
- [ ] Generator UI (inputs form → progress → result), draft + version persisted
- [ ] Regeneration with `revision_reason`

### M6 Drafts & versions
- [ ] Draft list w/ status filters; draft detail w/ preview, versions, compliance flags
- [ ] State machine implementation + guards
- [ ] Markdown preview rendering (sanitized)

### M7 Slack approval loop
- [ ] Slack adapter: post Block Kit approval message (approve/reject/revise buttons)
- [ ] `/api/webhooks/slack/interactive` + signature verification
- [ ] Reject/revise → modal feedback capture
- [ ] Approvals persisted; draft status updated; Slack message updated in place
- [ ] Dashboard fallback approval (Approvals section) when Slack unconfigured
- [ ] Audit logs for every decision

### M8 Governance & platform
- [ ] Design queue view (approved → approved_for_design → sent_to_design)
- [ ] Audit logs viewer (filter by action/entity/actor)
- [ ] Integrations page: Slack/Anthropic/Shopify(placeholder)/Figma(placeholder), encrypted credential storage, status display
- [ ] Analytics event schema + `POST /api/analytics/track` + typed event constants
- [ ] Settings: profile, org, team

### M9 Hardening & DX
- [ ] Security headers, CSP pass
- [ ] `/api/health`
- [ ] README: setup, deploy, rollback checklist
- [ ] `npm run build` + lint + typecheck clean; `npm audit` review
- [ ] End-to-end walkthrough of Definition of Done flow
- [ ] Update SECURITY_CHECKLIST.md statuses honestly

## Phase 2 (queued)
Shopify ingestion · competitor ingestion + scraping fallback · research library ·
Figma handoff package · training set (Module 5 tables) · preview pages

## Phase 3 (queued)
Shopify draft pages · Figma MCP · analytics build-out/OpenPanel decision ·
experiments/variants · performance dashboards

## Phase 4 (queued)
Auto publishing + rollback · A/B automation · winner detection · learning loop ·
multi-brand scale · Meta/Google/Foreplay integrations · agentic competitor monitoring
