# Deployment Notes — AdvertsAI

## Required environment variables

| Var | Purpose |
|---|---|
| `AUTH_SECRET` | Auth.js JWT signing (generate: `openssl rand -base64 32`) |
| `CREDENTIALS_ENCRYPTION_KEY` | encrypts stored integration credentials |
| `APP_URL` | canonical origin (e.g. `https://app.advertsai.com`) |
| `DATABASE_URL` | `postgres://…` in production (PGlite is dev-only) |
| `ANTHROPIC_API_KEY` | draft generation + competitor analysis |
| `SLACK_BOT_TOKEN` / `SLACK_SIGNING_SECRET` / `SLACK_APPROVAL_CHANNEL` | Slack review loop (optional — dashboard reviews work without) |
| `SHOPIFY_*` | store domain + Admin token (`write_content`) for publishing (optional) |
| `FIGMA_TOKEN` | design handoff comments (optional) |
| `CRON_SECRET` | protects `GET|POST /api/jobs/run` (trial notifications/expiry, winner detection, competitor monitoring). **Required for the trial scheduler** |
| `PLATFORM_ADMIN_EMAILS` | comma-separated emails with platform super-admin (trial management at `/admin`). **Required for trial administration** |
| `SEED_ADMIN_EMAIL/PASSWORD`, `SEED_REVIEWER_*` | only if running `db:seed` in a fresh environment |

`next.config.ts` and the SW need **no** per-environment configuration.

## Build & migrate

```bash
npm ci
npm run typecheck && npm run lint   # both clean as of this release
npm run db:migrate                  # Drizzle migrations (idempotent)
npm run build
npm start                           # or deploy .next to your platform
```

On Vercel: set the env vars, build command `npm run build` — no extra steps.

## Trial system deployment (added 2026-07-13)

Order matters:

1. **Migrate first** — `DATABASE_URL='<direct 5432 string>' npm run db:migrate`
   applies `drizzle/0005_*` (additive: enums, org columns, `trial_notifications`,
   `full_access_requests`, indexes) and backfills existing orgs with a trial
   window anchored at `created_at`. No destructive statements. Rollback =
   redeploy previous build (old code ignores the new columns/tables; to fully
   revert schema, drop the two tables + new columns/enums manually).
2. **Set env vars** — `PLATFORM_ADMIN_EMAILS` (your operator email) and
   `CRON_SECRET` (`openssl rand -base64 24`) in Production.
3. **Deploy** — `vercel.json` now ships a daily cron (`0 6 * * *` UTC) hitting
   `GET /api/jobs/run`; Vercel automatically sends `Authorization: Bearer
   $CRON_SECRET` when that env var exists. The middleware exempts the route;
   the route enforces the bearer itself (401 otherwise).
4. **Post-deploy validation** — sign in as a `PLATFORM_ADMIN_EMAILS` account →
   `/admin` lists all orgs; existing production orgs show trial state from the
   backfill. **Activate full access for your own operator org** (one click)
   so the owner workspace isn't on a countdown. Then
   `curl -X POST -H "Authorization: Bearer $CRON_SECRET" $APP_URL/api/jobs/run`
   twice — second run must report `"recorded":0`.
5. Trial docs: TRIAL_SYSTEM.md · SUPER_ADMIN_TRIAL_GUIDE.md ·
   TRIAL_NOTIFICATION_SYSTEM.md · TRIAL_ACCESS_RULES.md ·
   TRIAL_TESTING_CHECKLIST.md · TRIAL_SECURITY_REVIEW.md.

## Asset requirements

`public/icons/*`, `src/app/favicon.ico`, `public/sw.js` ship in the repo — no
build-time generation. Regenerate icons only via `node scripts/generate-icons.mjs`.

## Post-deployment tests (5 minutes)

1. `GET /manifest.webmanifest` → 200, name `AdvertsAI`, logged out.
2. `GET /sw.js` → 200 with `Cache-Control: no-cache, no-store, must-revalidate`.
3. Sign in on a phone; drawer nav works; approve/reject buttons full-width.
4. DevTools → Application → Service worker activated; Cache Storage contains
   only `_next/static`, `icons`, favicon after browsing.
5. Sign out → deep-link to `/drafts` → login redirect.
6. Lighthouse PWA pass (installability) if desired.

## Rollback

- App: redeploy the previous build (no schema changes shipped in the
  rebrand/PWA/mobile release — rollback is deploy-only).
- Service worker: deploying an older build serves the older `sw.js`; because it
  is `no-cache`, clients pick it up on next load and `activate` purges newer
  caches. To kill the SW entirely, ship a `sw.js` that calls
  `registration.unregister()` (keep the route serving 200, never 404).

## Cache / SW update considerations

- Bump `VERSION` in `public/sw.js` whenever cache semantics change — old caches
  are deleted on activate.
- Never let `/sw.js` become long-cached at the CDN; the header in
  `next.config.ts` must survive any CDN config.
- `_next/static` assets are content-hashed; stale cached copies are harmless.
