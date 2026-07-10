# DashboardAI — Advertorial Platform

AI-powered advertorial generation with human approval, compliance guardrails, and a
publishing pipeline. Built per [MASTER_PROMPT.md](MASTER_PROMPT.md); design docs:
[PROJECT_PLAN.md](PROJECT_PLAN.md) · [ARCHITECTURE.md](ARCHITECTURE.md) ·
[DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) · [SECURITY_CHECKLIST.md](SECURITY_CHECKLIST.md) ·
[TASKS.md](TASKS.md)

**Phase 1 (MVP) pipeline:**

```
Brand → Product Node → Generate (Claude) → Draft + versions → Send for review
→ Slack buttons or dashboard Approvals → decision + feedback captured
→ Design Queue → (Phase 2+: Figma → Shopify → Analytics → Learning loop)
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

## Notes & known limitations (Phase 1)

- **Generation runs in-request** (≤ ~60s). Queue abstraction lands with Phase 2 workers.
- **Rate limiting is in-memory** — swap to Redis/Upstash before multi-instance deploys.
- **Role changes** propagate within ~5 minutes (JWT re-validation) or on re-login.
- `npm audit`: 6 moderate findings, all in dev tooling (drizzle-kit's bundled esbuild
  dev server; Next's vendored postcss) — no production runtime exposure; recheck each release.
- Shopify/Figma integrations store config only; no calls until Phase 2/3.
