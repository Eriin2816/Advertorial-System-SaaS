import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import { requireActiveOrgAccess } from "@/server/services/access";
import {
  requirePermission,
  type AuthCtx,
} from "@/server/auth/permissions";
import { audit, auditExternal } from "@/server/services/audit";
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
  await requireActiveOrgAccess(ctx.orgId);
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
  await requireActiveOrgAccess(ctx.orgId);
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
  await requireActiveOrgAccess(ctx.orgId);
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

/* ── Phase 4: learning loop (Module 11) ──────────────────────────────── */

/**
 * When an experiment concludes, promote the winning version's headline, hook,
 * and CTAs into the research library as internal_winner CANDIDATES carrying
 * the measured conversion (never invented). Humans still approve them before
 * they feed generation — the review gate stays intact.
 */
export async function promoteWinnerToLibrary(
  orgId: string,
  experimentId: string,
  winner: {
    variantId: string;
    label: string;
    versionId: string;
    draftId: string;
    conversion: number;
    assigned: number;
    goal: number;
  },
  actorLabel: string,
): Promise<{ created: number }> {
  const versions = await db
    .select({
      content: schema.draftVersions.content,
      draftId: schema.draftVersions.draftId,
    })
    .from(schema.draftVersions)
    .where(
      and(
        eq(schema.draftVersions.id, winner.versionId),
        eq(schema.draftVersions.orgId, orgId),
      ),
    )
    .limit(1);
  const version = versions[0];
  if (!version) return { created: 0 };

  const drafts = await db
    .select({
      brandId: schema.advertorialDrafts.brandId,
      productNodeId: schema.advertorialDrafts.productNodeId,
      createdBy: schema.advertorialDrafts.createdBy,
    })
    .from(schema.advertorialDrafts)
    .where(
      and(
        eq(schema.advertorialDrafts.id, version.draftId),
        eq(schema.advertorialDrafts.orgId, orgId),
      ),
    )
    .limit(1);
  const draft = drafts[0];
  if (!draft) return { created: 0 };

  const content = version.content;
  const performanceNote = `Measured in experiment ${experimentId.slice(0, 8)}: ${winner.conversion}% conversion (${winner.goal}/${winner.assigned} assigned sessions), variant ${winner.label}.`;
  const sourceRef = `experiment:${experimentId} variant:${winner.label}`;

  const candidates: { type: TrainingItemType; content: string }[] = [];
  if (content.headlineOptions[0]) {
    candidates.push({ type: "hook", content: content.headlineOptions[0] });
  }
  if (content.hookOptions[0]) {
    candidates.push({ type: "hook", content: content.hookOptions[0] });
  }
  for (const cta of content.ctaBlocks.slice(0, 3)) {
    candidates.push({ type: "cta", content: cta.label });
  }
  if (content.mainAngle) {
    candidates.push({ type: "angle", content: content.mainAngle });
  }

  // Skip duplicates already promoted from this experiment.
  const existing = await db
    .select({ content: schema.trainingItems.content })
    .from(schema.trainingItems)
    .where(
      and(
        eq(schema.trainingItems.orgId, orgId),
        eq(schema.trainingItems.sourceRef, sourceRef),
      ),
    );
  const seen = new Set(existing.map((e) => e.content));

  let created = 0;
  for (const c of candidates) {
    if (seen.has(c.content)) continue;
    await db.insert(schema.trainingItems).values({
      orgId,
      brandId: draft.brandId,
      productNodeId: draft.productNodeId,
      type: c.type,
      content: c.content.slice(0, 4000),
      context: { experimentId, variant: winner.label },
      source: "internal_winner",
      sourceRef,
      performanceScore: null, // 0–100 scores stay human-entered
      performanceNote,
      status: "candidate",
      createdBy: draft.createdBy,
    });
    created++;
  }

  await auditExternal(orgId, actorLabel === "system" ? "system" : "user", actorLabel, "training_item.promoted_from_experiment", {
    entityType: "experiment",
    entityId: experimentId,
    metadata: { created, variant: winner.label, conversion: winner.conversion },
  });

  return { created };
}
