import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { requireCtx } from "@/server/auth/session";
import { hasPermission } from "@/server/auth/permissions";
import { listExperiments } from "@/server/services/experiments";
import { db, schema } from "@/server/db/client";
import {
  Badge,
  EmptyState,
  PageHeader,
  Table,
  TCell,
  THead,
  TRow,
} from "@/components/ui";
import { CreateExperimentForm, type DraftOption } from "./experiment-forms";

export const metadata = { title: "Experiments" };

const statusTone = {
  draft: "neutral",
  running: "cyan",
  stopped: "warning",
  concluded: "success",
} as const;

export default async function ExperimentsPage() {
  const ctx = await requireCtx();
  const experiments = await listExperiments(ctx);
  const canManage = hasPermission(ctx.role, "experiments:manage");

  // Drafts with their versions for the variant pickers.
  const draftRows = await db
    .select({
      id: schema.advertorialDrafts.id,
      title: schema.advertorialDrafts.title,
    })
    .from(schema.advertorialDrafts)
    .where(eq(schema.advertorialDrafts.orgId, ctx.orgId))
    .orderBy(desc(schema.advertorialDrafts.updatedAt))
    .limit(50);
  const versionRows = draftRows.length
    ? await db
        .select({
          id: schema.draftVersions.id,
          draftId: schema.draftVersions.draftId,
          version: schema.draftVersions.version,
        })
        .from(schema.draftVersions)
        .where(eq(schema.draftVersions.orgId, ctx.orgId))
        .orderBy(desc(schema.draftVersions.version))
    : [];
  const draftOptions: DraftOption[] = draftRows
    .map((d) => ({
      id: d.id,
      title: d.title,
      versions: versionRows.filter((v) => v.draftId === d.id),
    }))
    .filter((d) => d.versions.length > 0);

  return (
    <div>
      <PageHeader
        title="Experiments"
        description="A/B tests on tokenized assignment links — variant traffic, conversion tracking, and manual winner declaration (Module 10)."
      />

      <div className="space-y-6">
        {canManage &&
          (draftOptions.length >= 1 ? (
            <CreateExperimentForm drafts={draftOptions} />
          ) : (
            <EmptyState
              title="No drafts to test yet"
              description="Generate at least one advertorial draft (ideally two versions) to create an experiment."
            />
          ))}

        {experiments.length === 0 ? (
          draftOptions.length >= 1 && (
            <EmptyState
              title="No experiments yet"
              description="Create one above — assignment links are shareable without a login."
            />
          )
        ) : (
          <Table>
            <THead cols={["Experiment", "Brand", "Goal", "Status", "Started", ""]} />
            <tbody>
              {experiments.map(({ experiment, brandName }) => (
                <TRow key={experiment.id}>
                  <TCell>
                    <Link
                      href={`/experiments/${experiment.id}`}
                      className="text-sm font-medium text-ink hover:text-accent-strong"
                    >
                      {experiment.name}
                    </Link>
                    {experiment.hypothesis && (
                      <div className="mt-0.5 line-clamp-1 text-xs text-faint">
                        {experiment.hypothesis}
                      </div>
                    )}
                  </TCell>
                  <TCell className="text-muted">{brandName}</TCell>
                  <TCell>
                    <Badge tone="blue">{experiment.goalEvent}</Badge>
                  </TCell>
                  <TCell>
                    <Badge tone={statusTone[experiment.status]}>
                      {experiment.status}
                    </Badge>
                  </TCell>
                  <TCell className="whitespace-nowrap text-xs text-faint">
                    {experiment.startedAt
                      ? experiment.startedAt.toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })
                      : "—"}
                  </TCell>
                  <TCell className="text-right">
                    <Link
                      href={`/experiments/${experiment.id}`}
                      className="text-[13px] font-medium text-accent-strong hover:underline"
                    >
                      Results →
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
