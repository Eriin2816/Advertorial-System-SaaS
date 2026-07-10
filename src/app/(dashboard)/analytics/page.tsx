import { requireCtx } from "@/server/auth/session";
import { hasPermission } from "@/server/auth/permissions";
import {
  getEventSummary,
  getOrCreateTrackingKey,
} from "@/server/services/analytics";
import { ANALYTICS_EVENTS } from "@/shared/types";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const ctx = await requireCtx();
  const summary = await getEventSummary(ctx, 30);
  const isAdmin = hasPermission(ctx.role, "org:manage");
  const trackingKey = isAdmin ? await getOrCreateTrackingKey(ctx) : null;
  const total = summary.reduce((acc, r) => acc + Number(r.n), 0);
  const max = Math.max(1, ...summary.map((r) => Number(r.n)));

  return (
    <div>
      <PageHeader
        title="Analytics"
        description="Event foundation (Module 10). Funnels, sessions, and experiments build on this schema in Phase 3."
      />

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
