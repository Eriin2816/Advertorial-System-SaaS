import Link from "next/link";
import { requireCtx } from "@/server/auth/session";
import { hasPermission } from "@/server/auth/permissions";
import { getExperimentResults } from "@/server/services/experiments";
import {
  Badge,
  Card,
  CardHeader,
  PageHeader,
  Table,
  TCell,
  THead,
  TRow,
} from "@/components/ui";
import { DeclareWinnerForm, ExperimentControls } from "../experiment-forms";

export const metadata = { title: "Experiment" };

const statusTone = {
  draft: "neutral",
  running: "cyan",
  stopped: "warning",
  concluded: "success",
} as const;

export default async function ExperimentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireCtx();
  const { experiment, brandName, results } = await getExperimentResults(ctx, id);
  const canManage = hasPermission(ctx.role, "experiments:manage");
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const assignmentUrl = experiment.shareToken
    ? `${appUrl}/preview/x/${experiment.shareToken}`
    : null;
  const winner = results.find((r) => r.variantId === experiment.winnerVariantId);

  return (
    <div>
      <PageHeader
        title={experiment.name}
        description={`${brandName} · goal: ${experiment.goalEvent}${experiment.hypothesis ? ` · ${experiment.hypothesis}` : ""}`}
        actions={
          <div className="flex items-center gap-3">
            <Badge tone={statusTone[experiment.status]}>{experiment.status}</Badge>
            {canManage && (
              <ExperimentControls
                experimentId={experiment.id}
                status={experiment.status}
              />
            )}
          </div>
        }
      />

      <div className="space-y-6">
        {assignmentUrl && experiment.status === "running" && (
          <Card className="px-5 py-4">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">
              Assignment link — put this behind your ads/links
            </h4>
            <a
              href={assignmentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 block break-all font-mono text-sm text-accent-strong hover:underline"
            >
              {assignmentUrl}
            </a>
            <p className="mt-1.5 text-[13px] text-muted">
              Visitors are split {results.map((r) => `${r.label} ${r.weight}%`).join(" / ")}{" "}
              and stay on their variant (90-day cookie). Every event is tagged
              with the variant.
            </p>
          </Card>
        )}

        {experiment.status === "concluded" && winner && (
          <Card className="border-success/40 px-5 py-4">
            <div className="flex items-center gap-2">
              <Badge tone="success">winner: variant {winner.label}</Badge>
              <span className="text-sm text-ink-soft">
                {winner.draftTitle} (v{winner.version})
              </span>
            </div>
            {experiment.winnerNote && (
              <p className="mt-2 text-[13px] text-muted">“{experiment.winnerNote}”</p>
            )}
          </Card>
        )}

        <Card>
          <CardHeader
            title="Results"
            description="Unique sessions per variant. Conversion = goal sessions ÷ assigned sessions."
          />
          <Table>
            <THead cols={["Variant", "Draft", "Split", "Assigned", "Views", "Goal", "Conversion"]} />
            <tbody>
              {results.map((r) => (
                <TRow
                  key={r.variantId}
                  className={
                    r.variantId === experiment.winnerVariantId ? "bg-success-soft/40" : ""
                  }
                >
                  <TCell>
                    <Badge tone="blue">{r.label}</Badge>
                  </TCell>
                  <TCell>
                    <span className="text-sm text-ink">{r.draftTitle}</span>{" "}
                    <span className="text-xs text-faint">v{r.version}</span>
                  </TCell>
                  <TCell className="tabular-nums text-muted">{r.weight}%</TCell>
                  <TCell className="tabular-nums text-muted">{r.assigned}</TCell>
                  <TCell className="tabular-nums text-muted">{r.views}</TCell>
                  <TCell className="tabular-nums text-muted">{r.goal}</TCell>
                  <TCell>
                    <Badge tone={r.conversion > 0 ? "cyan" : "neutral"}>
                      {r.conversion}%
                    </Badge>
                  </TCell>
                </TRow>
              ))}
            </tbody>
          </Table>
          {canManage &&
            (experiment.status === "running" || experiment.status === "stopped") && (
              <div className="border-t border-line">
                <DeclareWinnerForm
                  experimentId={experiment.id}
                  variants={results.map((r) => ({ id: r.variantId, label: r.label }))}
                />
              </div>
            )}
        </Card>

        <p className="text-[13px] text-muted">
          Variant performance also appears in{" "}
          <Link href="/analytics" className="font-medium text-accent-strong hover:underline">
            Analytics
          </Link>
          . Winner detection stays manual in Phase 3 (per spec); automation lands in Phase 4.
        </p>
      </div>
    </div>
  );
}
