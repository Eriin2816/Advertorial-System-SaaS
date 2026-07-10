import Link from "next/link";
import { requireCtx } from "@/server/auth/session";
import { hasPermission } from "@/server/auth/permissions";
import { listTrainingItems } from "@/server/services/training";
import { listBrands } from "@/server/services/brands";
import { listProductNodes } from "@/server/services/productNodes";
import {
  TRAINING_ITEM_TYPES,
  TRAINING_STATUSES,
  type TrainingItemType,
  type TrainingStatus,
} from "@/shared/types";
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Table,
  TCell,
  THead,
  TRow,
} from "@/components/ui";
import { TrainingItemForm, PerformanceEditor } from "./research-forms";
import { setItemStatusAction } from "./actions";

export const metadata = { title: "Research Library" };

const statusTone = {
  candidate: "warning",
  approved: "success",
  rejected: "danger",
  archived: "neutral",
} as const;

const sourceTone = {
  internal_winner: "success",
  competitor: "cyan",
  manual: "neutral",
  ai_extracted: "blue",
} as const;

export default async function ResearchPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; status?: string }>;
}) {
  const { type, status } = await searchParams;
  const ctx = await requireCtx();
  const typeFilter = TRAINING_ITEM_TYPES.includes(type as TrainingItemType)
    ? (type as TrainingItemType)
    : undefined;
  const statusFilter = TRAINING_STATUSES.includes(status as TrainingStatus)
    ? (status as TrainingStatus)
    : undefined;

  const [items, brands, nodes] = await Promise.all([
    listTrainingItems(ctx, { type: typeFilter, status: statusFilter }),
    listBrands(ctx),
    listProductNodes(ctx),
  ]);
  const canWrite = hasPermission(ctx.role, "nodes:write");
  const canReview = hasPermission(ctx.role, "claims:write");

  const filterHref = (t?: string, s?: string) => {
    const params = new URLSearchParams();
    if (t) params.set("type", t);
    if (s) params.set("status", s);
    const q = params.toString();
    return q ? `/research?${q}` : "/research";
  };

  return (
    <div>
      <PageHeader
        title="Research Library"
        description="Module 5 — structured advertorial intelligence. Approved items feed the generator as winning examples; import candidates from competitor analysis."
      />

      <div className="space-y-6">
        {canWrite && (
          <TrainingItemForm
            brandOptions={brands.map((b) => ({ id: b.id, name: b.name }))}
            nodeOptions={nodes.map(({ node, brandName }) => ({
              id: node.id,
              name: node.name,
              brandId: node.brandId,
              brandName,
            }))}
          />
        )}

        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            <Link href={filterHref(undefined, status)}>
              <Badge tone={!typeFilter ? "blue" : "neutral"} className="cursor-pointer">
                all types
              </Badge>
            </Link>
            {TRAINING_ITEM_TYPES.map((t) => (
              <Link key={t} href={filterHref(t, status)}>
                <Badge
                  tone={typeFilter === t ? "blue" : "neutral"}
                  className="cursor-pointer"
                >
                  {t.replaceAll("_", " ")}
                </Badge>
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Link href={filterHref(type, undefined)}>
              <Badge tone={!statusFilter ? "blue" : "neutral"} className="cursor-pointer">
                all statuses
              </Badge>
            </Link>
            {TRAINING_STATUSES.map((s) => (
              <Link key={s} href={filterHref(type, s)}>
                <Badge
                  tone={statusFilter === s ? "blue" : "neutral"}
                  className="cursor-pointer"
                >
                  {s}
                </Badge>
              </Link>
            ))}
          </div>
        </div>

        {items.length === 0 ? (
          <EmptyState
            title="No training items match"
            description="Add items manually, or capture and analyze competitor pages, then import the analysis."
            action={
              <Link href="/competitors">
                <Button variant="secondary">Go to Competitors</Button>
              </Link>
            }
          />
        ) : (
          <Table>
            <THead cols={["Item", "Type", "Source", "Performance", "Status", ""]} />
            <tbody>
              {items.map(({ item, brandName }) => (
                <TRow key={item.id}>
                  <TCell>
                    <div className="max-w-md text-sm text-ink">{item.content}</div>
                    <div className="mt-0.5 text-xs text-faint">
                      {brandName}
                      {item.sourceRef ? ` · ${item.sourceRef.slice(0, 60)}` : ""}
                      {item.feedback ? ` · feedback: ${item.feedback.slice(0, 80)}` : ""}
                    </div>
                    {item.complianceNotes && (
                      <div className="mt-0.5 text-xs text-warning">
                        ⚠ {item.complianceNotes.slice(0, 100)}
                      </div>
                    )}
                  </TCell>
                  <TCell className="whitespace-nowrap text-muted">
                    {item.type.replaceAll("_", " ")}
                  </TCell>
                  <TCell>
                    <Badge tone={sourceTone[item.source]}>
                      {item.source.replaceAll("_", " ")}
                    </Badge>
                  </TCell>
                  <TCell>
                    {canWrite ? (
                      <PerformanceEditor
                        itemId={item.id}
                        score={item.performanceScore}
                        note={item.performanceNote}
                      />
                    ) : (
                      <span className="text-xs text-muted">
                        {item.performanceScore != null
                          ? `${item.performanceScore}/100`
                          : "—"}
                      </span>
                    )}
                  </TCell>
                  <TCell>
                    <Badge tone={statusTone[item.status]}>{item.status}</Badge>
                  </TCell>
                  <TCell className="text-right">
                    {canReview && (
                      <div className="flex justify-end gap-1">
                        {item.status !== "approved" && (
                          <form action={setItemStatusAction}>
                            <input type="hidden" name="itemId" value={item.id} />
                            <input type="hidden" name="status" value="approved" />
                            <Button size="sm" variant="success" type="submit">
                              ✓
                            </Button>
                          </form>
                        )}
                        {item.status !== "rejected" && (
                          <form action={setItemStatusAction}>
                            <input type="hidden" name="itemId" value={item.id} />
                            <input type="hidden" name="status" value="rejected" />
                            <Button size="sm" variant="danger" type="submit">
                              ✕
                            </Button>
                          </form>
                        )}
                        {item.status !== "archived" && (
                          <form action={setItemStatusAction}>
                            <input type="hidden" name="itemId" value={item.id} />
                            <input type="hidden" name="status" value="archived" />
                            <Button size="sm" variant="ghost" type="submit">
                              archive
                            </Button>
                          </form>
                        )}
                      </div>
                    )}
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
