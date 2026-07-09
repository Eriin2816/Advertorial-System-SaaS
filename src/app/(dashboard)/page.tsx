import Link from "next/link";
import { requireCtx } from "@/server/auth/session";
import { getOverviewStats } from "@/server/services/stats";
import { PageHeader, Card, StatusBadge } from "@/components/ui";
import { Icon, type IconName } from "@/components/icons";

function StatCard({
  label,
  value,
  icon,
  href,
  highlight,
}: {
  label: string;
  value: number;
  icon: IconName;
  href: string;
  highlight?: boolean;
}) {
  return (
    <Link href={href} className="group">
      <Card
        className={`px-5 py-4 transition-shadow group-hover:shadow-pop ${highlight && value > 0 ? "border-accent/40" : ""}`}
      >
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-semibold uppercase tracking-wide text-muted">
            {label}
          </span>
          <Icon
            name={icon}
            className={`h-4 w-4 ${highlight && value > 0 ? "text-accent-strong" : "text-faint"}`}
          />
        </div>
        <div className="mt-2 font-display text-3xl font-bold tabular-nums text-ink">
          {value}
        </div>
      </Card>
    </Link>
  );
}

export default async function OverviewPage() {
  const ctx = await requireCtx();
  const stats = await getOverviewStats(ctx);

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${ctx.name.split(" ")[0]}`}
        description="Pipeline status across brands, drafts, and approvals."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Brands" value={stats.brands} icon="brand" href="/brands" />
        <StatCard label="Product Nodes" value={stats.nodes} icon="node" href="/product-nodes" />
        <StatCard label="Drafts" value={stats.drafts} icon="draft" href="/drafts" />
        <StatCard
          label="Awaiting Review"
          value={stats.pendingReview}
          icon="approval"
          href="/approvals"
          highlight
        />
        <StatCard label="In Design" value={stats.inDesign} icon="design" href="/design-queue" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        {/* Recent drafts */}
        <Card className="lg:col-span-3">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="font-display text-[15px] font-semibold text-ink">
              Recent drafts
            </h2>
            <Link
              href="/drafts"
              className="text-[13px] font-medium text-accent-strong hover:underline"
            >
              View all
            </Link>
          </div>
          {stats.recentDrafts.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm text-muted">No drafts yet.</p>
              <Link
                href="/generator"
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-accent-strong hover:underline"
              >
                <Icon name="sparkle" className="h-4 w-4" />
                Generate your first advertorial
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-line/70">
              {stats.recentDrafts.map((d) => (
                <li key={d.id}>
                  <Link
                    href={`/drafts/${d.id}`}
                    className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-sunken/40"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-ink">
                        {d.title}
                      </div>
                      <div className="text-xs text-faint">{d.brandName}</div>
                    </div>
                    <StatusBadge status={d.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Recent activity */}
        <Card className="lg:col-span-2">
          <div className="border-b border-line px-5 py-3.5">
            <h2 className="font-display text-[15px] font-semibold text-ink">
              Activity
            </h2>
          </div>
          {stats.recentActivity.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted">
              No activity recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-line/70">
              {stats.recentActivity.map((a) => (
                <li key={a.id} className="px-5 py-2.5">
                  <div className="font-mono text-[11px] text-accent-strong">
                    {a.action}
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-xs text-muted">
                    <span className="truncate">{a.actorLabel}</span>
                    <span className="shrink-0 text-faint">
                      {a.createdAt.toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
