import Link from "next/link";
import { eq } from "drizzle-orm";
import { requireCtx } from "@/server/auth/session";
import { db, schema } from "@/server/db/client";
import { PageHeader, Card, Badge, EmptyState } from "@/components/ui";

export const metadata = { title: "Competitors" };

export default async function CompetitorsPage() {
  const ctx = await requireCtx();
  const brands = await db
    .select({
      id: schema.brands.id,
      name: schema.brands.name,
      competitorList: schema.brands.competitorList,
    })
    .from(schema.brands)
    .where(eq(schema.brands.orgId, ctx.orgId));

  const withCompetitors = brands.filter((b) => b.competitorList.length > 0);

  return (
    <div>
      <PageHeader
        title="Competitors"
        description="Competitor references per brand. Page ingestion and angle extraction arrive in Phase 2."
      />
      {withCompetitors.length === 0 ? (
        <EmptyState
          title="No competitors tracked yet"
          description="Add competitor references on a brand's settings. Automated competitor page ingestion ships in Phase 2."
        />
      ) : (
        <div className="space-y-4">
          {withCompetitors.map((b) => (
            <Card key={b.id}>
              <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
                <Link
                  href={`/brands/${b.id}`}
                  className="font-display text-[15px] font-semibold text-ink hover:text-accent-strong"
                >
                  {b.name}
                </Link>
                <Badge tone="neutral">{b.competitorList.length} tracked</Badge>
              </div>
              <ul className="divide-y divide-line/70">
                {b.competitorList.map((c) => (
                  <li
                    key={c.name}
                    className="flex items-center justify-between px-5 py-3"
                  >
                    <div>
                      <div className="text-sm font-medium text-ink">
                        {c.name}
                      </div>
                      {c.notes && (
                        <div className="text-xs text-muted">{c.notes}</div>
                      )}
                    </div>
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-xs text-accent-strong hover:underline"
                    >
                      {c.url}
                    </a>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
