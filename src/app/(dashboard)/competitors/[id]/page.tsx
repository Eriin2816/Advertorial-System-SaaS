import Link from "next/link";
import { requireCtx } from "@/server/auth/session";
import { hasPermission } from "@/server/auth/permissions";
import { getSnapshot } from "@/server/services/competitors";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import {
  AnalyzeButton,
  ImportAnalysisButton,
  PasteTextForm,
} from "../competitor-forms";

export const metadata = { title: "Competitor snapshot" };

const statusTone = {
  pending: "neutral",
  fetched: "blue",
  blocked: "warning",
  failed: "danger",
  analyzed: "success",
  manual: "cyan",
} as const;

export default async function SnapshotPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireCtx();
  const snapshot = await getSnapshot(ctx, id);
  const canWrite = hasPermission(ctx.role, "nodes:write");
  const a = snapshot.analysis;

  return (
    <div>
      <PageHeader
        title={snapshot.competitorName}
        description={snapshot.url}
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={statusTone[snapshot.status]}>{snapshot.status}</Badge>
            {canWrite && snapshot.extractedText && (
              <AnalyzeButton snapshotId={snapshot.id} reanalyze={Boolean(a)} />
            )}
            {canWrite && a && <ImportAnalysisButton snapshotId={snapshot.id} />}
          </div>
        }
      />

      {(snapshot.status === "blocked" || snapshot.status === "failed") &&
        canWrite && (
          <Card className="mb-6">
            <CardHeader
              title="Manual fallback"
              description={
                snapshot.error ??
                "Automatic fetch didn't work — paste the page text to continue."
              }
            />
            <div className="px-5 py-4">
              <PasteTextForm snapshotId={snapshot.id} />
            </div>
          </Card>
        )}

      <div className="grid gap-6 lg:grid-cols-2">
        {a ? (
          <div className="space-y-6">
            <Card>
              <CardHeader title="Page summary" />
              <p className="px-5 py-4 text-sm leading-relaxed text-ink-soft">
                {a.pageSummary}
              </p>
              {(a.personaTargeting || a.pricingPositioning) && (
                <div className="space-y-2 border-t border-line px-5 py-4 text-[13px] text-ink-soft">
                  {a.personaTargeting && (
                    <p>
                      <span className="font-semibold text-ink">Persona:</span>{" "}
                      {a.personaTargeting}
                    </p>
                  )}
                  {a.pricingPositioning && (
                    <p>
                      <span className="font-semibold text-ink">Pricing:</span>{" "}
                      {a.pricingPositioning}
                    </p>
                  )}
                </div>
              )}
            </Card>

            {a.pageFlow.length > 0 && (
              <Card>
                <CardHeader title="Page flow" />
                <ol className="space-y-2 px-5 py-4">
                  {a.pageFlow.map((s, i) => (
                    <li key={i} className="flex gap-3 text-sm">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[11px] font-semibold text-primary">
                        {i + 1}
                      </span>
                      <div>
                        <span className="font-medium text-ink">{s.section}</span>
                        {s.purpose && (
                          <span className="text-muted"> — {s.purpose}</span>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </Card>
            )}

            {(a.offerStructure || a.guarantee) && (
              <Card>
                <CardHeader title="Offer" />
                <div className="space-y-2 px-5 py-4 text-sm text-ink-soft">
                  {a.offerStructure && <p>{a.offerStructure}</p>}
                  {a.guarantee && (
                    <p className="text-muted">Guarantee: {a.guarantee}</p>
                  )}
                </div>
              </Card>
            )}

            {a.complianceObservations.length > 0 && (
              <Card>
                <CardHeader title="Compliance observations" />
                <ul className="space-y-1.5 px-5 py-4">
                  {a.complianceObservations.map((c, i) => (
                    <li key={i} className="flex gap-2 text-[13px] text-warning">
                      <span>⚠</span> {c}
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
        ) : (
          <Card>
            <CardHeader
              title="No analysis yet"
              description={
                snapshot.extractedText
                  ? "Run Claude analysis to extract hooks, CTAs, claims, offer structure, and page flow."
                  : "Capture the page text first (fetch succeeded pages are ready automatically)."
              }
            />
            <p className="px-5 py-6 text-center text-sm text-muted">
              {snapshot.extractedText
                ? `${snapshot.extractedText.length.toLocaleString()} characters of page text ready.`
                : "Waiting for page text."}
            </p>
          </Card>
        )}

        <div className="space-y-6">
          {a && (
            <>
              {a.hooks.length + a.headlines.length > 0 && (
                <Card>
                  <CardHeader title="Hooks & headlines" />
                  <ul className="divide-y divide-line/70">
                    {[...a.headlines, ...a.hooks].map((h, i) => (
                      <li key={i} className="px-5 py-2.5 text-sm text-ink-soft">
                        “{h}”
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
              {a.ctas.length > 0 && (
                <Card>
                  <CardHeader title="CTAs" />
                  <div className="flex flex-wrap gap-1.5 px-5 py-4">
                    {a.ctas.map((c, i) => (
                      <Badge key={i} tone="cyan">
                        {c}
                      </Badge>
                    ))}
                  </div>
                </Card>
              )}
              {a.claims.length > 0 && (
                <Card>
                  <CardHeader
                    title="Claims observed"
                    description="Research reference only — competitor claims are never usable copy."
                  />
                  <ul className="divide-y divide-line/70">
                    {a.claims.map((c, i) => (
                      <li key={i} className="px-5 py-2.5 text-[13px] text-ink-soft">
                        {c}
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
              {a.proofElements.length > 0 && (
                <Card>
                  <CardHeader title="Proof elements" />
                  <ul className="divide-y divide-line/70">
                    {a.proofElements.map((p, i) => (
                      <li key={i} className="px-5 py-2.5 text-[13px] text-muted">
                        📎 {p}
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </>
          )}

          {snapshot.extractedText && (
            <Card>
              <CardHeader
                title="Extracted page text"
                description={`${snapshot.extractedText.length.toLocaleString()} characters${snapshot.pageTitle ? ` · “${snapshot.pageTitle}”` : ""}`}
              />
              <pre className="max-h-96 overflow-y-auto whitespace-pre-wrap px-5 py-4 font-mono text-[11.5px] leading-relaxed text-muted">
                {snapshot.extractedText.slice(0, 8000)}
                {snapshot.extractedText.length > 8000 ? "\n… (truncated preview)" : ""}
              </pre>
            </Card>
          )}
        </div>
      </div>

      <p className="mt-6 text-[13px] text-muted">
        Imported items land in the{" "}
        <Link href="/research" className="font-medium text-accent-strong hover:underline">
          Research Library
        </Link>{" "}
        as candidates for review.
      </p>
    </div>
  );
}
