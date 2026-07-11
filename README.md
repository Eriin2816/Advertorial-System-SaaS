# AdvertsAI — AI Advertorial & Landing Page Automation Platform

AdvertsAI is an AI-powered platform for advertorial generation, approval
workflows, landing page production, analytics, experimentation, and Shopify
publishing. Installable as a PWA, fully mobile-responsive. Built per
[MASTER_PROMPT.md](MASTER_PROMPT.md); design docs:
[PROJECT_PLAN.md](PROJECT_PLAN.md) · [ARCHITECTURE.md](ARCHITECTURE.md) ·
[DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) · [SECURITY_CHECKLIST.md](SECURITY_CHECKLIST.md) ·
[TASKS.md](TASKS.md) · [CHANGELOG.md](CHANGELOG.md)

**PWA & mobile:** [PWA_IMPLEMENTATION.md](PWA_IMPLEMENTATION.md) ·
[MOBILE_RESPONSIVE_AUDIT.md](MOBILE_RESPONSIVE_AUDIT.md) ·
[MOBILE_TESTING_CHECKLIST.md](MOBILE_TESTING_CHECKLIST.md) ·
[SECURITY_REVIEW_PWA_MOBILE.md](SECURITY_REVIEW_PWA_MOBILE.md) ·
[DEPLOYMENT_NOTES.md](DEPLOYMENT_NOTES.md) ·
[REBRAND_ADVERTSAI.md](REBRAND_ADVERTSAI.md)

> Formerly "DashboardAI" — the rename touched user-facing surfaces only;
> internal identifiers and schema are unchanged.

**Pipeline (Phase 1 + Phase 2):**

```
Brand → Product Node → Generate (Claude + approved winning examples)
→ Draft + versions → Send for review (mints public preview link)
→ Slack buttons or dashboard Approvals → decision + feedback captured
→ Design Queue → Handoff package (JSON/Markdown) → (Phase 3: Figma MCP → Shopify)

Research side: capture competitor pages (manual-paste fallback for protected pages)
→ Claude analysis → import as candidates → approve in Research Library
→ approved items feed the generator. Shopify products sync into a local cache.
```

## Stack

Next.js (App Router) · TypeScript · Tailwind 4 · Drizzle ORM · Postgres
(embedded PGlite in dev, Supabase/any Postgres in prod) · Auth.js v5 ·
Claude API (`@anthropic-ai/sdk`, structured outputs) · Slack Web API.

## Local setup

```bash
npm install

# Required env (see .env.example for everything)
cat > .env.local <<EOF
AUTH_SECRET=$(openssl rand -base64 32)
CREDENTIALS_ENCRYPTION_KEY=$(openssl rand -base64 32)
APP_URL=http://localhost:3000
ANTHROPIC_API_KEY=sk-ant-…        # required for generation
EOF

npm run db:setup    # migrate + seed (LifePro brand, Dumbbells node, claims)
npm run dev         # http://localhost:3000
```

The seed prints generated passwords for `admin@lab.local` (super admin) and
`brendan@lab.local` (copy reviewer) — change them after first login, or set
`SEED_ADMIN_PASSWORD` / `SEED_REVIEWER_PASSWORD` before seeding.

**Dev database:** with `DATABASE_URL` unset, an embedded Postgres (PGlite) lives in
`.data/pg` — zero install, but strictly **single-process**: stop `npm run dev` before
running any `db:*` script. Delete `.data/pg` and re-run `db:setup` to reset.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js dev / production build / serve |
| `npm run db:generate` | Generate SQL migration from Drizzle schema changes |
| `npm run db:migrate` / `db:seed` / `db:setup` | Apply migrations / seed / both |
| `npm run lint` / `typecheck` | ESLint / `tsc --noEmit` |

## Slack approval setup (optional — dashboard Approvals works without it)

1. Create a Slack app → bot token scopes: `chat:write` (+ `channels:history` to
   update messages in place). Install to workspace.
2. Enable **Interactivity** → Request URL: `https://<your-app>/api/webhooks/slack/interactive`.
3. Env: `SLACK_BOT_TOKEN`, `SLACK_SIGNING_SECRET`, `SLACK_APPROVAL_CHANNEL`
   (channel/user ID for Brendan) — or store the token per-org in **Integrations**.

Approve/Reject/Request-revision buttons post back signed payloads; reject/revision
open a modal for required feedback; the message updates in place with the outcome.

## Deployment (Vercel + Supabase reference)

1. Create a Supabase project; set `DATABASE_URL` (pooled connection string).
2. Run `npm run db:migrate` against it (CI step or locally with `DATABASE_URL` set).
3. Vercel: import repo, set env vars (`DATABASE_URL`, `AUTH_SECRET`,
   `CREDENTIALS_ENCRYPTION_KEY`, `ANTHROPIC_API_KEY`, `APP_URL`, Slack vars).
4. Walk SECURITY_CHECKLIST.md §11 (pre-production gate) before real traffic —
   includes Supabase RLS, shared-store rate limiting, secret rotation.

**Rollback checklist:** redeploy previous Vercel build → if a migration was involved,
restore Supabase point-in-time backup or apply a down migration → verify `/api/health`
→ check Audit Logs for actions during the incident window.

## Phase 2 feature notes

- **Preview links** (`/preview/<token>`): unguessable capability URLs minted when a
  draft is sent for review — reviewers see a real advertorial page without login,
  clearly bannered as a draft. Instrumented with `advertorial_view`, scroll depth,
  and `cta_click` events (requires the org tracking key from Analytics).
- **Design handoff**: download from a draft's sidebar or the Design Queue —
  Markdown for humans, JSON for the Phase 3 Figma-MCP automation.
- **Shopify sync**: set store domain + Admin API token in Integrations, then sync
  from the brand page. Read scope is enough for Phase 2 (`read_products`, `read_content`).
- **Jobs**: ingestion runs through a persistent job table (retries + backoff). For
  schedulers, `POST /api/jobs/run` with `Authorization: Bearer $CRON_SECRET`.

## Phase 3 feature notes

- **Experiments** (`/experiments`): A/B any two draft versions. The assignment
  link (`/preview/x/<token>`) splits traffic by weight with a 90-day sticky
  cookie; every event carries the variant. Results compare assigned/views/goal
  conversion; winners are declared manually (recorded + audited).
- **Analytics** (`/analytics`): internal module (OpenPanel is AGPL — used as a
  concept reference only). Reader funnel, per-draft landing page performance
  scores, and brand rollups — all from measured events.
- **Shopify publishing** (`/shopify`): pages are created **hidden**, published
  only by a second explicit action (also moves the draft to `published`), and
  can be unpublished as rollback. Token needs `write_content`. Every step lands
  in the page's deployment log + audit trail.
- **Figma** (Integrations → Figma): posts the handoff package as a comment on
  your file (`file_comments:write`); set a default file key or enter one per
  send from the Design Queue. In-file content creation requires a Figma plugin.

## Phase 4 feature notes

- **Automated winner detection**: each running experiment shows a live
  significance readout (two-proportion z-test). Arm "auto-conclude" and the
  system declares the winner at ≥95% confidence once every variant hits the
  sample minimum — audited as the `winner-detector` system actor. Automation
  runs through the cron sweep; point a scheduler at
  `POST /api/jobs/run` with `Authorization: Bearer $CRON_SECRET`.
- **Learning loop**: concluding an experiment (manually or automatically)
  promotes the winning headline/hook/CTAs/angle into the Research Library as
  internal-winner candidates carrying their *measured* conversion. Approve them
  to feed future generations — the human review gate stays.
- **Apply winner**: one click updates the deployed Shopify page to the winning
  version (requires an existing page; logged in the deployment log).
- **Ad performance (Module 4D)**: import Meta/Google CSV exports (or manual
  rows) on Analytics — CPA/ROAS/CTR computed per brand from imported figures
  only. Direct API sync is credential-gated and lands in the same table.
- **Agentic competitor monitoring**: tracked competitor pages are re-captured
  daily (cron sweep) or on demand, diffed against the previous snapshot
  (word-shingle similarity), and flagged + audited when content shifts ≥15%.

## Notes & known limitations (Phase 1–4)

- **Generation runs in-request** (≤ ~60s). Queue abstraction lands with Phase 2 workers.
- **Rate limiting is in-memory** — swap to Redis/Upstash before multi-instance deploys.
- **Role changes** propagate within ~5 minutes (JWT re-validation) or on re-login.
- `npm audit`: 6 moderate findings, all in dev tooling (drizzle-kit's bundled esbuild
  dev server; Next's vendored postcss) — no production runtime exposure; recheck each release.
- Shopify/Figma integrations store config only; no calls until Phase 2/3.
