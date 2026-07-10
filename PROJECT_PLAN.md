# PROJECT_PLAN.md — DashboardAI Advertorial Platform

> Source of truth for scope and sequencing. Derived from `MASTER_PROMPT.md`.
> Status: **All 4 phases complete** (P1–P2: 2026-07-10, P3–P4: 2026-07-11) — see
> TASKS.md. Remaining items are credential-gated (external API access required).

---

## 1. What we are building

A production-grade, multi-tenant SaaS dashboard that automates the advertorial pipeline:

```
Brand → Product Node → Generate Advertorial (Claude) → Save Draft →
Send to Slack (Brendan) → Approve / Reject / Request Revision →
Capture Feedback → Design Queue → (Phase 2+) Figma → Shopify → Analytics → Learning Loop
```

First tenant/brand: **LifePro**. First category node: **Dumbbells**.
First output goal: a production-worthy, claim-safe advertorial draft for LifePro dumbbells.

## 2. Non-negotiable principles

1. Not a fragile prototype — modular service-layer architecture, typed schemas, migrations.
2. **No AI copy is ever published without human approval** (enforced by state machine).
3. Claim safety: only approved claims; restricted claims are flagged; sensitive categories (medical, clinical, financial, weight-loss, legal) require explicit approval.
4. Tier 3 security from day one (see `SECURITY_CHECKLIST.md`).
5. No secrets in the repo or in frontend code. `.env.example` documents every variable.
6. Every sensitive action is audit-logged.
7. Lab-integrated domain, not a silo: all integrations behind service interfaces so the platform degrades gracefully when an external service is down.
8. No mocked production flows unless clearly labeled as such in code and UI.

## 3. Stack (decided — rationale in ARCHITECTURE.md)

| Layer      | Choice                                                                   |
| ---------- | ------------------------------------------------------------------------ |
| Frontend   | Next.js (App Router) + TypeScript + Tailwind CSS                         |
| Backend    | Next.js route handlers + server actions over a dedicated **service layer** |
| Database   | Postgres-first via **Drizzle ORM**; PGlite (embedded Postgres) for local dev, Supabase/Postgres for staging & prod — same schema/migrations |
| Auth       | Auth.js (NextAuth v5) — credentials + OAuth-ready, JWT sessions, multi-tenant orgs, RBAC |
| AI         | Claude API (`@anthropic-ai/sdk`), structured JSON output validated with Zod |
| Approvals  | Slack Web API + Block Kit interactivity, signed-webhook verification      |
| Analytics  | Internal event schema first (Option B baseline); OpenPanel self-host evaluated in Phase 3 (AGPL — never copy code into this repo) |
| Deployment | Vercel (app) + Supabase (DB) target; Docker-ready structure               |

## 4. Phases

### Phase 1 — MVP foundation (CURRENT)

Deliverables (from MASTER_PROMPT "MVP Scope — Phase 1"):

1. SaaS dashboard shell (sidebar sections, premium light UI, deep blue/graphite/cyan accents)
2. Auth + organization system (multi-tenant, invitations, 8 roles)
3. Brand management (LifePro first)
4. Product/category nodes (Dumbbells first)
5. LifePro seed data structure
6. Advertorial copy generator using Claude (structured prompt + output schema)
7. Draft management with versioning
8. Slack approval workflow to Brendan (approve / reject / request revision + feedback capture)
9. Compliance claims guardrails (approved/restricted claims, risk flags, sensitive-category gating)
10. Basic analytics event schema
11. Integration settings page (Slack, Anthropic, Shopify placeholders; encrypted credentials)
12. Audit logs
13. Production security baseline

**Definition of Done (Phase 1):** the end-to-end loop runs:
Brand → Node → Generate → Draft saved → Slack review → decision + feedback captured → approved draft appears in Design Queue → all actions logged → RBAC enforced.

### Phase 2 ✅ (built & verified 2026-07-10)

- Shopify data ingestion (products via Admin REST; Assets API investigated — REST
  Asset restricted for public apps, Phase 3 publishing uses GraphQL themeFilesUpsert)
- Competitor page ingestion with bot-block detection + manual-paste fallback and
  Claude structured analysis (hooks/CTAs/claims/offer/flow/proof)
- Research library (Module 5 training items with review states + human-only scores)
- Figma handoff package (JSON Figma-MCP-ready + Markdown; wireframe metadata,
  CTA hierarchy, image prompts, asset requirements)
- Prompt v2: approved research items injected as winning examples (ids recorded)
- Preview-ready advertorial pages (tokenized public links, analytics-instrumented)
- Queue-shaped jobs layer (retries/backoff; /api/jobs/run for schedulers)

### Phase 3 ✅ (built & verified 2026-07-11)

- Shopify draft page creation: pages created hidden via Admin REST, explicit human
  publish gate, unpublish rollback, per-page deployment log (Liquid-safe HTML)
- Figma integration: handoff pushed as a file comment via REST (content creation
  needs a plugin — deferred to Phase 4 with Figma MCP write support)
- Analytics: **internal module chosen** (OpenPanel is AGPL — concept reference
  only); reader funnel, per-draft landing page performance scores, brand rollups
- Experiments: A/B on tokenized assignment URLs (weighted + sticky), variant-tagged
  events, results comparison, manual winner declaration (automation is Phase 4)

### Phase 4 ✅ (built & verified 2026-07-11)

- Winner detection automated: significance testing (two-proportion z-test) with
  opt-in auto-conclude at ≥95% confidence + sample minimums, run autonomously by
  the cron sweep; manual declaration always available
- Learning loop: concluded experiments promote winning copy into the Research
  Library as internal-winner candidates carrying measured conversion; approved
  items feed generation (prompt v2) — publish/apply actions stay human-gated
- "Apply winner" updates the deployed Shopify page to the winning version, on top
  of the existing hidden-create → explicit-publish → rollback pipeline
- Ad performance data (Module 4D): manual/CSV import tagged meta/google/manual
  with CPA/ROAS/CTR rollups; **API sync for Meta/Google/Foreplay is
  credential-gated** and plugs into the same table when access exists
- Agentic competitor monitoring: autonomous daily re-capture + similarity diffing
  with change flags and audit; on-demand per-brand runs
- Multi-brand scaling: brand filters + brand-scoped rollups across the dashboard

## 5. Milestones for Phase 1 (build order)

| # | Milestone                                            | Verifies |
| - | ---------------------------------------------------- | -------- |
| 1 | Repo scaffold, tooling, env, DB schema + migrations  | `npm run db:migrate && npm run db:seed` |
| 2 | Auth, orgs, RBAC, middleware protection              | login/logout, role-gated routes |
| 3 | Dashboard shell + navigation                         | all sections reachable |
| 4 | Brands + product nodes + claims library CRUD         | LifePro/Dumbbells manageable in UI |
| 5 | AI generation engine + generator UI                  | structured draft generated & validated |
| 6 | Draft management + versions + status state machine   | revise/regenerate loop |
| 7 | Slack approval loop (send, buttons, modal feedback)  | decision round-trips into DB |
| 8 | Design queue + audit logs + integrations + analytics schema | approved drafts flow onward, actions logged |
| 9 | Security hardening + `npm run build` clean + docs    | checklist pass |

## 6. Explicit constraints honored

- Never invent performance data, clinical/medical/financial/legal proof. Missing data ⇒ explicit `MISSING — requires human input` placeholders.
- OpenPanel is AGPL: reference for concepts only; no code copied (see ARCHITECTURE.md §9).
- Feature flags + env config for every integration; system runs with integrations unconfigured (degraded, clearly surfaced in UI).

## 7. Out of scope for Phase 1 (tracked, not forgotten)

Shopify ingestion/publishing, Figma automation, scraping, OpenPanel deployment,
experiments engine, ad-platform integrations, automated winner detection.
Schema stubs for these exist where cheap (analytics events, experiment columns documented in DATABASE_SCHEMA.md).
