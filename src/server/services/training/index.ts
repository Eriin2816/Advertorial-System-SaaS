import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import {
  requirePermission,
  type AuthCtx,
} from "@/server/auth/permissions";
import { audit } from "@/server/services/audit";
import { getSnapshot } from "@/server/services/competitors";
import { NotFoundError, ValidationError } from "@/server/lib/errors";
import type {
  TrainingItemType,
  TrainingStatus,
  TrainingSource,
} from "@/shared/types";

export interface TrainingItemInput {
  brandId: string;
  productNodeId?: string | null;
  type: TrainingItemType;
  content: string;
  context?: Record<string, unknown>;
  source?: TrainingSource;
  sourceRef?: string;
  performanceScore?: number | null;
  performanceNote?: string;
  complianceNotes?: string;
}

export async function listTrainingItems(
  ctx: AuthCtx,
  filter: {
    brandId?: string;
    type?: TrainingItemType;
    status?: TrainingStatus;
  } = {},
) {
  requirePermission(ctx, "brands:read");
  const conditions = [eq(schema.trainingItems.orgId, ctx.orgId)];
  if (filter.brandId) conditions.push(eq(schema.trainingItems.brandId, filter.brandId));
  if (filter.type) conditions.push(eq(schema.trainingItems.type, filter.type));
  if (filter.status) conditions.push(eq(schema.trainingItems.status, filter.status));
  return db
    .select({
      item: schema.trainingItems,
      brandName: schema.brands.name,
    })
    .from(schema.trainingItems)
    .innerJoin(schema.brands, eq(schema.brands.id, schema.trainingItems.brandId))
    .where(and(...conditions))
    .orderBy(asc(schema.trainingItems.type), asc(schema.trainingItems.createdAt));
}

export async function createTrainingItem(ctx: AuthCtx, input: TrainingItemInput) {
  requirePermission(ctx, "nodes:write");
  if (!input.content.trim()) throw new ValidationError("Content is required.");
  if (
    input.performanceScore != null &&
    (input.performanceScore < 0 || input.performanceScore > 100)
  ) {
    throw new ValidationError("Performance score must be 0–100.");
  }

  const [item] = await db
    .insert(schema.trainingItems)
    .values({
      orgId: ctx.orgId,
      brandId: input.brandId,
      productNodeId: input.productNodeId ?? null,
      type: input.type,
      content: input.content.trim().slice(0, 4000),
      context: input.context ?? {},
      source: input.source ?? "manual",
      sourceRef: input.sourceRef ?? null,
      performanceScore: input.performanceScore ?? null,
      performanceNote: input.performanceNote?.slice(0, 1000) ?? null,
      complianceNotes: input.complianceNotes?.slice(0, 1000) ?? null,
      createdBy: ctx.userId,
    })
    .returning();

  await audit(ctx, "training_item.created", {
    entityType: "training_item",
    entityId: item.id,
    metadata: { type: item.type, source: item.source },
  });
  return item;
}

export async function setTrainingItemStatus(
  ctx: AuthCtx,
  itemId: string,
  status: TrainingStatus,
  feedback?: string,
) {
  requirePermission(ctx, "claims:write"); // reviewer-level action
  const rows = await db
    .select()
    .from(schema.trainingItems)
    .where(
      and(
        eq(schema.trainingItems.id, itemId),
        eq(schema.trainingItems.orgId, ctx.orgId),
      ),
    )
    .limit(1);
  if (!rows[0]) throw new NotFoundError("Training item not found.");

  await db
    .update(schema.trainingItems)
    .set({
      status,
      feedback: feedback?.slice(0, 2000) ?? rows[0].feedback,
      version: rows[0].version + 1,
    })
    .where(eq(schema.trainingItems.id, itemId));

  await audit(ctx, `training_item.${status}`, {
    entityType: "training_item",
    entityId: itemId,
    metadata: { type: rows[0].type, feedback: feedback?.slice(0, 300) },
  });
}

export async function updateTrainingItemPerformance(
  ctx: AuthCtx,
  itemId: string,
  input: { performanceScore?: number | null; performanceNote?: string },
) {
  requirePermission(ctx, "nodes:write");
  if (
    input.performanceScore != null &&
    (input.performanceScore < 0 || input.performanceScore > 100)
  ) {
    throw new ValidationError("Performance score must be 0–100.");
  }
  const rows = await db
    .select({ id: schema.trainingItems.id, version: schema.trainingItems.version })
    .from(schema.trainingItems)
    .where(
      and(
        eq(schema.trainingItems.id, itemId),
        eq(schema.trainingItems.orgId, ctx.orgId),
      ),
    )
    .limit(1);
  if (!rows[0]) throw new NotFoundError("Training item not found.");
  await db
    .update(schema.trainingItems)
    .set({
      performanceScore: input.performanceScore ?? null,
      performanceNote: input.performanceNote?.slice(0, 1000) ?? null,
      version: rows[0].version + 1,
    })
    .where(eq(schema.trainingItems.id, itemId));
}

/** Import an analyzed competitor snapshot as candidate training items. */
export async function importSnapshotAnalysis(ctx: AuthCtx, snapshotId: string) {
  requirePermission(ctx, "nodes:write");
  const snapshot = await getSnapshot(ctx, snapshotId);
  if (!snapshot.analysis) {
    throw new ValidationError("Analyze the snapshot before importing.");
  }
  const a = snapshot.analysis;
  const base = {
    brandId: snapshot.brandId,
    source: "competitor" as const,
    sourceRef: `${snapshot.url} (snapshot ${snapshot.id.slice(0, 8)})`,
  };

  const items: TrainingItemInput[] = [
    ...a.hooks.map((content) => ({ ...base, type: "hook" as const, content })),
    ...a.headlines.map((content) => ({
      ...base,
      type: "hook" as const,
      content,
      context: { kind: "headline" },
    })),
    ...a.ctas.map((content) => ({ ...base, type: "cta" as const, content })),
    ...a.claims.map((content) => ({
      ...base,
      type: "claim" as const,
      content,
      complianceNotes:
        "Competitor claim — research reference only; never usable copy without the claims-library process.",
    })),
    ...a.proofElements.map((content) => ({
      ...base,
      type: "proof" as const,
      content,
    })),
  ];
  if (a.offerStructure) {
    items.push({
      ...base,
      type: "offer",
      content: a.offerStructure,
      context: { guarantee: a.guarantee },
    });
  }
  if (a.pageFlow.length > 0) {
    items.push({
      ...base,
      type: "flow_template",
      content: a.pageFlow.map((s) => s.section).join(" → "),
      context: { sections: a.pageFlow },
    });
  }
  if (a.personaTargeting) {
    items.push({ ...base, type: "persona", content: a.personaTargeting });
  }

  let created = 0;
  for (const item of items) {
    await createTrainingItem(ctx, item);
    created++;
  }

  await audit(ctx, "training_item.imported_from_snapshot", {
    entityType: "competitor_snapshot",
    entityId: snapshotId,
    metadata: { created },
  });
  return { created };
}

/** Approved items for a brand/node — injected into generation prompts (v2). */
export async function getApprovedExamples(
  orgId: string,
  brandId: string,
  productNodeId: string,
) {
  const rows = await db
    .select()
    .from(schema.trainingItems)
    .where(
      and(
        eq(schema.trainingItems.orgId, orgId),
        eq(schema.trainingItems.brandId, brandId),
        eq(schema.trainingItems.status, "approved"),
      ),
    )
    .orderBy(asc(schema.trainingItems.type));
  // Node-scoped items beat brand-wide when both exist; cap per type to keep prompts lean.
  const relevant = rows.filter(
    (r) => !r.productNodeId || r.productNodeId === productNodeId,
  );
  const byType = new Map<string, typeof relevant>();
  for (const item of relevant) {
    const list = byType.get(item.type) ?? [];
    if (list.length < 5) list.push(item);
    byType.set(item.type, list);
  }
  return [...byType.values()].flat();
}
