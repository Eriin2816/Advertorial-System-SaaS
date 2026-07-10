import Link from "next/link";
import { requireCtx } from "@/server/auth/session";
import { hasPermission } from "@/server/auth/permissions";
import { listBrands } from "@/server/services/brands";
import { listSnapshots } from "@/server/services/competitors";
import {
  Badge,
  EmptyState,
  PageHeader,
  Table,
  TCell,
  THead,
  TRow,
} from "@/components/ui";
import { CaptureForm } from "./competitor-forms";

export const metadata = { title: "Competitors" };

const statusTone = {
  pending: "neutral",
  fetched: "blue",
  blocked: "warning",
  failed: "danger",
  analyzed: "success",
  manual: "cyan",
} as const;

export default async function CompetitorsPage() {
  const ctx = await requireCtx();
  const [brands, snapshots] = await Promise.all([
    listBrands(ctx),
    listSnapshots(ctx),
  ]);
  const canWrite = hasPermission(ctx.role, "nodes:write");
  const brandNames = new Map(brands.map((b) => [b.id, b.name]));

  const competitorSuggestions = brands.flatMap((b) =>
    b.competitorList.map((c) => ({ name: c.name, url: c.url })),
  );

  return (
    <div>
      <PageHeader
        title="Competitors"
        description="Capture competitor landing pages, extract the copy, and analyze hooks, CTAs, claims, offers, and page flow with Claude."
      />

      <div className="space-y-6">
        {canWrite && (
          <CaptureForm
            brandOptions={brands.map((b) => ({ id: b.id, name: b.name }))}
            competitorSuggestions={competitorSuggestions}
          />
        )}

        {snapshots.length === 0 ? (
          <EmptyState
            title="No captures yet"
            description="Capture a competitor landing page above to start building the research corpus."
          />
        ) : (
          <Table>
            <THead cols={["Competitor / Page", "Brand", "Status", "Analysis", "Captured", ""]} />
            <tbody>
              {snapshots.map((s) => (
                <TRow key={s.id}>
                  <TCell>
                    <Link
                      href={`/competitors/${s.id}`}
                      className="text-sm font-medium text-ink hover:text-accent-strong"
                    >
                      {s.competitorName}
                    </Link>
                    <div className="mt-0.5 max-w-md truncate font-mono text-xs text-faint">
                      {s.url}
                    </div>
                    {s.error && (
                      <div className="mt-0.5 max-w-md text-xs text-warning">
                        {s.error.slice(0, 100)}
                      </div>
                    )}
                  </TCell>
                  <TCell className="text-muted">
                    {brandNames.get(s.brandId) ?? "—"}
                  </TCell>
                  <TCell>
                    <Badge tone={statusTone[s.status]}>{s.status}</Badge>
                  </TCell>
                  <TCell className="text-xs text-muted">
                    {s.analysis
                      ? `${s.analysis.hooks.length} hooks · ${s.analysis.ctas.length} CTAs · ${s.analysis.claims.length} claims`
                      : "—"}
                  </TCell>
                  <TCell className="whitespace-nowrap text-xs text-faint">
                    {s.fetchedAt
                      ? s.fetchedAt.toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })
                      : "—"}
                  </TCell>
                  <TCell className="text-right">
                    <Link
                      href={`/competitors/${s.id}`}
                      className="text-[13px] font-medium text-accent-strong hover:underline"
                    >
                      Open →
                    </Link>
                  </TCell>
                </TRow>
              ))}
            </tbody>
          </Table>
        )}
      </div>
    </div>
  );
}
