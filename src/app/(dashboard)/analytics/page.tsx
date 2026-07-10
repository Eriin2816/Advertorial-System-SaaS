import Link from "next/link";
import { requireCtx } from "@/server/auth/session";
import { hasPermission } from "@/server/auth/permissions";
import {
  getBrandRollup,
  getDraftPerformance,
  getEventSummary,
  getFunnel,
  getOrCreateTrackingKey,
} from "@/server/services/analytics";
import { summarizeAdPerformance } from "@/server/services/adMetrics";
import { listBrands } from "@/server/services/brands";
import { ANALYTICS_EVENTS } from "@/shared/types";
import { AdImportForm } from "./ad-import-form";
import {
  Badge,
  Card,
  CardHeader,
  PageHeader,
  StatusBadge,
  Table,
  TCell,
  THead,
  TRow,
} from "@/components/ui";

export const metadata = { title: "Analytics" };

const STEP_LABELS: Record<string, string> = {
  advertorial_view: "Viewed page",
  scroll_50: "Read 50%+",
  cta_click: "Clicked CTA",
};

export default async function AnalyticsPage() {
  const ctx = await requireCtx();
  const [summary, funnel, draftPerf, brandRollup, adSummary, brands] =
    await Promise.all([
      getEventSummary(ctx, 30),
      getFunnel(ctx, 30),
      getDraftPerformance(ctx, 30),
      getBrandRollup(ctx, 30),
      summarizeAdPerformance(ctx, 90),
      listBrands(ctx),
    ]);
  const canImportAds = hasPermission(ctx.role, "nodes:write");
  const isAdmin = hasPermission(ctx.role, "org:manage");
  const trackingKey = isAdmin ? await getOrCreateTrackingKey(ctx) : null;
  const total = summary.reduce((acc, r) => acc + Number(r.n), 0);
  const max = Math.max(1, ...summary.map((r) => Number(r.n)));
  const funnelMax = Math.max(1, ...funnel.map((f) => f.sessions));

  return (
    <div>
      <PageHeader
        title="Analytics"
        description="Internal analytics module (Module 10). Reader funnel, landing page performance, and brand rollups from measured events — scores are never invented."
      />

      {/* Ad performance (Module 4D) */}
      <div className="mb-6">
        <Card>
          <CardHeader
            title="Ad performance — last 90 days"
            description="Imported spend/results by source (Module 4D). CPA and ROAS are computed from imported figures only; Meta/Google API sync lands when credentials are connected."
          />
          {adSummary.length === 0 ? (
            <p className="px-5 py-6 text-center text-sm text-muted">
              No ad data imported yet{canImportAds ? " — paste a CSV export below" : ""}.
            </p>
          ) : (
            <Table>
              <THead cols={["Brand", "Spend", "Impressions", "Clicks", "CTR", "Conversions", "CPA", "ROAS"]} />
              <tbody>
                {adSummary.map((a) => (
                  <TRow key={a.brandId}>
                    <TCell className="font-medium text-ink">{a.brandName}</TCell>
                    <TCell className="tabular-nums text-muted">${a.spend.toLocaleString()}</TCell>
                    <TCell className="tabular-nums text-muted">{a.impressions.toLocaleString()}</TCell>
                    <TCell className="tabular-nums text-muted">{a.clicks.toLocaleString()}</TCell>
                    <TCell className="tabular-nums text-muted">{a.ctr != null ? `${a.ctr}%` : "—"}</TCell>
                    <TCell className="tabular-nums text-muted">{a.conversions.toLocaleString()}</TCell>
                    <TCell>
                      <Badge tone="blue">{a.cpa != null ? `$${a.cpa}` : "—"}</Badge>
                    </TCell>
                    <TCell>
                      <Badge tone={a.roas != null && a.roas >= 1 ? "success" : "neutral"}>
                        {a.roas != null ? `${a.roas}×` : "—"}
                      </Badge>
                    </TCell>
                  </TRow>
                ))}
              </tbody>
            </Table>
          )}
          {canImportAds && brands.length > 0 && (
            <div className="border-t border-line">
              <AdImportForm
                brandOptions={brands.map((b) => ({ id: b.id, name: b.name }))}
              />
            </div>
          )}
        </Card>
      </div>

      {/* Funnel + performance */}
      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader
            title="Reader funnel"
            description="Unique sessions, last 30 days."
          />
          <div className="space-y-3 px-5 py-4">
            {funnel.every((f) => f.sessions === 0) ? (
              <p className="py-4 text-center text-sm text-muted">
                No reader events yet — share a preview link or run an
                experiment to start measuring.
              </p>
            ) : (
              funnel.map((f, i) => {
                const prev = i > 0 ? funnel[i - 1].sessions : null;
                const rate =
                  prev && prev > 0
                    ? Math.round((f.sessions / prev) * 100)
                    : null;
                return (
                  <div key={f.step}>
                    <div className="mb-1 flex items-center justify-between text-[13px]">
                      <span className="text-ink-soft">
                        {STEP_LABELS[f.step] ?? f.step}
                      </span>
                      <span className="tabular-nums text-muted">
                        {f.sessions}
                        {rate != null && (
                          <span className="ml-1.5 text-faint">({rate}%)</span>
                        )}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-sunken">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${(f.sessions / funnelMax) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Landing page performance"
            description="Per draft — score = % of viewing sessions that clicked a CTA."
          />
          {draftPerf.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">
              No per-draft reader data yet.
            </p>
          ) : (
            <Table>
              <THead cols={["Draft", "Views", "Read 50%", "CTA clicks", "Score", "Status"]} />
              <tbody>
                {draftPerf.map((d) => (
                  <TRow key={d.id}>
                    <TCell>
                      <Link
                        href={`/drafts/${d.id}`}
                        className="text-sm font-medium text-ink hover:text-accent-strong"
                      >
                        {d.title.length > 48 ? `${d.title.slice(0, 47)}…` : d.title}
                      </Link>
                      <div className="text-xs text-faint">
                        {d.brandName} → {d.nodeName}
                      </div>
                    </TCell>
                    <TCell className="tabular-nums text-muted">{d.views}</TCell>
                    <TCell className="tabular-nums text-muted">{d.scroll50}</TCell>
                    <TCell className="tabular-nums text-muted">{d.ctaClicks}</TCell>
                    <TCell>
                      <Badge
                        tone={d.score >= 10 ? "success" : d.score > 0 ? "cyan" : "neutral"}
                      >
                        {d.score}
                      </Badge>
                    </TCell>
                    <TCell>
                      <StatusBadge status={d.status} />
                    </TCell>
                  </TRow>
                ))}
              </tbody>
            </Table>
          )}
          {brandRollup.length > 0 && (
            <div className="flex flex-wrap gap-2 border-t border-line px-5 py-3">
              {brandRollup.map((b) => (
                <Badge key={b.id} tone="blue">
                  {b.name}: {b.views} views · {b.ctaClicks} CTA · score {b.score}
                </Badge>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Events — last 30 days"
            actions={<Badge tone="cyan">{total} total</Badge>}
          />
          {summary.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted">
              No events yet. Pipeline events (approvals, publishes) and landing
              page events land here automatically.
            </p>
          ) : (
            <ul className="space-y-2.5 px-5 py-4">
              {summary.map((row) => (
                <li key={row.eventName}>
                  <div className="mb-1 flex items-center justify-between text-[13px]">
                    <span className="font-mono text-ink-soft">{row.eventName}</span>
                    <span className="tabular-nums text-muted">{Number(row.n)}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-sunken">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${(Number(row.n) / max) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          {trackingKey && (
            <Card>
              <CardHeader
                title="Ingest endpoint"
                description="Instrument landing pages with this key."
              />
              <div className="space-y-3 px-5 py-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Tracking key
                  </div>
                  <code className="mt-1 block break-all rounded-lg bg-sunken px-3 py-2 font-mono text-xs text-ink-soft">
                    {trackingKey}
                  </code>
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Example
                  </div>
                  <pre className="mt-1 overflow-x-auto rounded-lg bg-sunken px-3 py-2 font-mono text-[11px] leading-relaxed text-ink-soft">
{`fetch("/api/analytics/track", {
  method: "POST",
  headers: {
    "content-type": "application/json",
    "x-tracking-key": "…",
  },
  body: JSON.stringify({
    event: "advertorial_view",
    sessionId, visitorId, url,
  }),
})`}
                  </pre>
                </div>
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title="Tracked event schema" />
            <div className="flex flex-wrap gap-1.5 px-5 py-4">
              {ANALYTICS_EVENTS.map((e) => (
                <Badge key={e} tone="neutral">
                  {e}
                </Badge>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
