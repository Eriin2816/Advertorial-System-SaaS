import { and, asc, countDistinct, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import { requireActiveOrgAccess } from "@/server/services/access";
import {
  requirePermission,
  type AuthCtx,
} from "@/server/auth/permissions";
import { audit, auditExternal } from "@/server/services/audit";
import { twoProportionTest } from "@/server/lib/stats";
import { randomToken } from "@/server/lib/crypto";
import { NotFoundError, ValidationError } from "@/server/lib/errors";
import { ANALYTICS_EVENTS } from "@/shared/types";

/**
 * Module 10 — experimentation. Phase 3 scope per spec: create variants,
 * assign traffic, track conversion, compare performance, declare winner
 * manually. Automation (winner detection) is Phase 4.
 */

export interface VariantInput {
  label: string;
  draftId: string;
  versionId: string;
  weight: number;
}

export async function listExperiments(ctx: AuthCtx) {
  requirePermission(ctx, "analytics:read");
  return db
    .select({
      experiment: schema.experiments,
      brandName: schema.brands.name,
    })
    .from(schema.experiments)
    .innerJoin(schema.brands, eq(schema.brands.id, schema.experiments.brandId))
    .where(eq(schema.experiments.orgId, ctx.orgId))
    .orderBy(desc(schema.experiments.updatedAt));
}

export async function getExperiment(ctx: AuthCtx, experimentId: string) {
  requirePermission(ctx, "analytics:read");
  const rows = await db
    .select({
      experiment: schema.experiments,
      brandName: schema.brands.name,
    })
    .from(schema.experiments)
    .innerJoin(schema.brands, eq(schema.brands.id, schema.experiments.brandId))
    .where(
      and(
        eq(schema.experiments.id, experimentId),
        eq(schema.experiments.orgId, ctx.orgId),
      ),
    )
    .limit(1);
  if (!rows[0]) throw new NotFoundError("Experiment not found.");

  const variants = await db
    .select({
      variant: schema.experimentVariants,
      draftTitle: schema.advertorialDrafts.title,
      version: schema.draftVersions.version,
    })
    .from(schema.experimentVariants)
    .innerJoin(
      schema.advertorialDrafts,
      eq(schema.advertorialDrafts.id, schema.experimentVariants.draftId),
    )
    .innerJoin(
      schema.draftVersions,
      eq(schema.draftVersions.id, schema.experimentVariants.versionId),
    )
    .where(eq(schema.experimentVariants.experimentId, experimentId))
    .orderBy(asc(schema.experimentVariants.label));

  return { ...rows[0], variants };
}

export async function createExperiment(
  ctx: AuthCtx,
  input: {
    name: string;
    hypothesis: string;
    goalEvent: string;
    variants: VariantInput[];
  },
) {
  requirePermission(ctx, "experiments:manage");
  await requireActiveOrgAccess(ctx.orgId);
  if (input.variants.length < 2) {
    throw new ValidationError("An experiment needs at least two variants.");
  }
  const labels = new Set(input.variants.map((v) => v.label));
  if (labels.size !== input.variants.length) {
    throw new ValidationError("Variant labels must be unique.");
  }
  if (input.variants.some((v) => v.weight < 1 || v.weight > 99)) {
    throw new ValidationError("Variant weights must be between 1 and 99.");
  }
  if (!ANALYTICS_EVENTS.includes(input.goalEvent as (typeof ANALYTICS_EVENTS)[number])) {
    throw new ValidationError("Unknown goal event.");
  }

  // All variants must reference org-owned drafts/versions of the same brand.
  const draftIds = [...new Set(input.variants.map((v) => v.draftId))];
  const drafts = await db
    .select()
    .from(schema.advertorialDrafts)
    .where(
      and(
        eq(schema.advertorialDrafts.orgId, ctx.orgId),
        inArray(schema.advertorialDrafts.id, draftIds),
      ),
    );
  if (drafts.length !== draftIds.length) {
    throw new NotFoundError("Draft not found.");
  }
  const brandIds = new Set(drafts.map((d) => d.brandId));
  if (brandIds.size > 1) {
    throw new ValidationError("All variants must belong to the same brand.");
  }
  const versionRows = await db
    .select({
      id: schema.draftVersions.id,
      draftId: schema.draftVersions.draftId,
    })
    .from(schema.draftVersions)
    .where(
      and(
        eq(schema.draftVersions.orgId, ctx.orgId),
        inArray(schema.draftVersions.id, input.variants.map((v) => v.versionId)),
      ),
    );
  for (const v of input.variants) {
    const ok = versionRows.some(
      (r) => r.id === v.versionId && r.draftId === v.draftId,
    );
    if (!ok) throw new ValidationError("A variant references an invalid version.");
  }

  const first = drafts[0];
  const [experiment] = await db
    .insert(schema.experiments)
    .values({
      orgId: ctx.orgId,
      brandId: first.brandId,
      productNodeId: first.productNodeId,
      name: input.name.trim().slice(0, 200),
      hypothesis: input.hypothesis.trim().slice(0, 2000),
      goalEvent: input.goalEvent,
      createdBy: ctx.userId,
    })
    .returning();

  await db.insert(schema.experimentVariants).values(
    input.variants.map((v) => ({
      orgId: ctx.orgId,
      experimentId: experiment.id,
      label: v.label.trim().slice(0, 10).toUpperCase(),
      draftId: v.draftId,
      versionId: v.versionId,
      weight: Math.round(v.weight),
    })),
  );

  await audit(ctx, "experiment.created", {
    entityType: "experiment",
    entityId: experiment.id,
    metadata: { name: experiment.name, variants: input.variants.length },
  });
  return experiment;
}

export async function startExperiment(ctx: AuthCtx, experimentId: string) {
  requirePermission(ctx, "experiments:manage");
  await requireActiveOrgAccess(ctx.orgId);
  const { experiment } = await getExperiment(ctx, experimentId);
  if (experiment.status !== "draft" && experiment.status !== "stopped") {
    throw new ValidationError("Only draft or stopped experiments can start.");
  }
  const shareToken = experiment.shareToken ?? randomToken(18);
  await db
    .update(schema.experiments)
    .set({ status: "running", shareToken, startedAt: new Date() })
    .where(eq(schema.experiments.id, experimentId));

  // Spec §Module 13: experiment launch is a sensitive, audited action.
  await audit(ctx, "experiment.launched", {
    entityType: "experiment",
    entityId: experimentId,
    metadata: { name: experiment.name },
  });
  return shareToken;
}

export async function stopExperiment(ctx: AuthCtx, experimentId: string) {
  requirePermission(ctx, "experiments:manage");
  await requireActiveOrgAccess(ctx.orgId);
  const { experiment } = await getExperiment(ctx, experimentId);
  if (experiment.status !== "running") {
    throw new ValidationError("Only running experiments can be stopped.");
  }
  await db
    .update(schema.experiments)
    .set({ status: "stopped", stoppedAt: new Date() })
    .where(eq(schema.experiments.id, experimentId));
  await audit(ctx, "experiment.stopped", {
    entityType: "experiment",
    entityId: experimentId,
  });
}

/** Manual winner declaration (spec: manual first, automated in Phase 4). */
export async function declareWinner(
  ctx: AuthCtx,
  experimentId: string,
  variantId: string,
  note: string,
) {
  requirePermission(ctx, "experiments:manage");
  await requireActiveOrgAccess(ctx.orgId);
  const { experiment, variants } = await getExperiment(ctx, experimentId);
  const variant = variants.find((v) => v.variant.id === variantId);
  if (!variant) throw new NotFoundError("Variant not found.");
  if (experiment.status !== "running" && experiment.status !== "stopped") {
    throw new ValidationError("Declare a winner on a running or stopped experiment.");
  }

  await db
    .update(schema.experiments)
    .set({
      status: "concluded",
      winnerVariantId: variantId,
      winnerDeclaredBy: ctx.userId,
      winnerDeclaredAt: new Date(),
      winnerNote: note.trim().slice(0, 2000) || null,
      stoppedAt: experiment.stoppedAt ?? new Date(),
    })
    .where(eq(schema.experiments.id, experimentId));

  await audit(ctx, "experiment.winner_declared", {
    entityType: "experiment",
    entityId: experimentId,
    metadata: { variant: variant.variant.label, note: note.slice(0, 300) },
  });

  // Learning loop (Module 11): manual declarations feed the library too.
  const { results } = await loadResults(ctx.orgId, experimentId);
  const winnerResult = results.find((r) => r.variantId === variantId);
  if (winnerResult) {
    const { promoteWinnerToLibrary } = await import("@/server/services/training");
    await promoteWinnerToLibrary(ctx.orgId, experimentId, winnerResult, ctx.email);
  }
}

export interface VariantResult {
  variantId: string;
  label: string;
  draftTitle: string;
  version: number;
  versionId: string;
  draftId: string;
  weight: number;
  assigned: number;
  views: number;
  goal: number;
  conversion: number;
}

export interface SignificanceSummary {
  leader: VariantResult;
  runnerUp: VariantResult;
  confidence: number | null; // % that leader truly beats runner-up
  sampleOk: boolean;
  minSampleSize: number;
  decisionReady: boolean; // sampleOk && confidence ≥ 95
  note: string;
}

/** Ctx-free core: variants + measured results (used by UI and system jobs). */
async function loadResults(orgId: string, experimentId: string) {
  const expRows = await db
    .select({
      experiment: schema.experiments,
      brandName: schema.brands.name,
    })
    .from(schema.experiments)
    .innerJoin(schema.brands, eq(schema.brands.id, schema.experiments.brandId))
    .where(
      and(
        eq(schema.experiments.id, experimentId),
        eq(schema.experiments.orgId, orgId),
      ),
    )
    .limit(1);
  if (!expRows[0]) throw new NotFoundError("Experiment not found.");
  const { experiment, brandName } = expRows[0];

  const variants = await db
    .select({
      variant: schema.experimentVariants,
      draftTitle: schema.advertorialDrafts.title,
      version: schema.draftVersions.version,
    })
    .from(schema.experimentVariants)
    .innerJoin(
      schema.advertorialDrafts,
      eq(schema.advertorialDrafts.id, schema.experimentVariants.draftId),
    )
    .innerJoin(
      schema.draftVersions,
      eq(schema.draftVersions.id, schema.experimentVariants.versionId),
    )
    .where(eq(schema.experimentVariants.experimentId, experimentId))
    .orderBy(asc(schema.experimentVariants.label));

  const variantIds = variants.map((v) => v.variant.id);
  const rows = variantIds.length
    ? await db
        .select({
          variantId: schema.analyticsEvents.variantId,
          eventName: schema.analyticsEvents.eventName,
          sessions: countDistinct(schema.analyticsEvents.sessionId),
        })
        .from(schema.analyticsEvents)
        .where(
          and(
            eq(schema.analyticsEvents.orgId, orgId),
            inArray(schema.analyticsEvents.variantId, variantIds),
          ),
        )
        .groupBy(
          schema.analyticsEvents.variantId,
          schema.analyticsEvents.eventName,
        )
    : [];

  const results: VariantResult[] = variants.map((v) => {
    const mine = rows.filter((r) => r.variantId === v.variant.id);
    const get = (ev: string) =>
      Number(mine.find((r) => r.eventName === ev)?.sessions ?? 0);
    const assigned = get("variant_assigned");
    const goal = get(experiment.goalEvent);
    return {
      variantId: v.variant.id,
      label: v.variant.label,
      draftTitle: v.draftTitle,
      version: v.version,
      versionId: v.variant.versionId,
      draftId: v.variant.draftId,
      weight: v.variant.weight,
      assigned,
      views: get("advertorial_view"),
      goal,
      conversion: assigned > 0 ? Math.round((goal / assigned) * 1000) / 10 : 0,
    };
  });

  return { experiment, brandName, variants, results };
}

/** Significance of the current leader vs runner-up (Phase 4 detection). */
export function computeSignificance(
  results: VariantResult[],
  minSampleSize: number,
): SignificanceSummary | null {
  if (results.length < 2) return null;
  const sorted = [...results].sort((a, b) => b.conversion - a.conversion);
  const [leader, runnerUp] = sorted;
  const test = twoProportionTest(
    leader.goal,
    leader.assigned,
    runnerUp.goal,
    runnerUp.assigned,
  );
  const sampleOk = results.every((r) => r.assigned >= minSampleSize);
  const confidence = test?.confidence ?? null;
  const decisionReady = sampleOk && confidence != null && confidence >= 95;

  const parts: string[] = [];
  if (confidence == null) {
    parts.push("Not enough signal for a significance test yet.");
  } else {
    parts.push(
      `${leader.label} leads ${runnerUp.label} — ${leader.conversion}% vs ${runnerUp.conversion}% (${confidence}% confidence${confidence >= 95 ? "" : ", needs ≥95%"}).`,
    );
  }
  parts.push(
    sampleOk
      ? `Sample size OK (every variant ≥ ${minSampleSize} assigned).`
      : `Waiting on samples: ${results.map((r) => `${r.label}=${r.assigned}`).join(", ")} of ≥ ${minSampleSize} each.`,
  );
  return {
    leader,
    runnerUp,
    confidence,
    sampleOk,
    minSampleSize,
    decisionReady,
    note: parts.join(" "),
  };
}

/** Per-variant results + significance (dashboard path). */
export async function getExperimentResults(ctx: AuthCtx, experimentId: string) {
  requirePermission(ctx, "analytics:read");
  const data = await loadResults(ctx.orgId, experimentId);
  const significance = computeSignificance(
    data.results,
    data.experiment.minSampleSize,
  );
  return { ...data, significance };
}

/** Toggle automated winner detection (Phase 4). */
export async function updateExperimentSettings(
  ctx: AuthCtx,
  experimentId: string,
  input: { autoConclude: boolean; minSampleSize: number },
) {
  requirePermission(ctx, "experiments:manage");
  await requireActiveOrgAccess(ctx.orgId);
  await getExperiment(ctx, experimentId);
  if (input.minSampleSize < 10 || input.minSampleSize > 100_000) {
    throw new ValidationError("Minimum sample size must be between 10 and 100000.");
  }
  await db
    .update(schema.experiments)
    .set({
      autoConclude: input.autoConclude,
      minSampleSize: Math.round(input.minSampleSize),
    })
    .where(eq(schema.experiments.id, experimentId));
  await audit(ctx, "experiment.settings_changed", {
    entityType: "experiment",
    entityId: experimentId,
    metadata: input,
  });
}

/**
 * System evaluation (job handler path): persists the evaluation and — only
 * when auto-conclude is enabled, samples are met, and confidence ≥ 95% —
 * declares the winner as the system actor and feeds the learning loop.
 */
export async function evaluateExperiment(orgId: string, experimentId: string) {
  const { experiment, results } = await loadResults(orgId, experimentId);
  if (experiment.status !== "running") {
    return { evaluated: false, reason: `experiment is ${experiment.status}` };
  }
  const significance = computeSignificance(results, experiment.minSampleSize);
  const note = significance?.note ?? "Not enough variants to evaluate.";

  await db
    .update(schema.experiments)
    .set({ evaluatedAt: new Date(), evaluationNote: note })
    .where(eq(schema.experiments.id, experimentId));

  if (!(experiment.autoConclude && significance?.decisionReady)) {
    return { evaluated: true, concluded: false, note };
  }

  const winner = significance.leader;
  await db
    .update(schema.experiments)
    .set({
      status: "concluded",
      winnerVariantId: winner.variantId,
      winnerDeclaredBy: null, // system decision — no user id
      winnerDeclaredAt: new Date(),
      winnerNote: `Auto-declared: ${note}`,
      stoppedAt: new Date(),
    })
    .where(eq(schema.experiments.id, experimentId));

  await auditExternal(orgId, "system", "winner-detector", "experiment.winner_declared_auto", {
    entityType: "experiment",
    entityId: experimentId,
    metadata: {
      variant: winner.label,
      confidence: significance.confidence,
      conversion: winner.conversion,
    },
  });

  // Learning loop (Module 11): winning copy → research library candidates.
  const { promoteWinnerToLibrary } = await import("@/server/services/training");
  await promoteWinnerToLibrary(orgId, experimentId, winner, "system");

  return { evaluated: true, concluded: true, winner: winner.label, note };
}

/* ── Public assignment path (no ctx — capability token) ─────────────── */

export async function getRunningExperimentByToken(token: string) {
  if (!token || token.length < 10 || token.length > 64) {
    throw new NotFoundError("Experiment not found.");
  }
  const rows = await db
    .select()
    .from(schema.experiments)
    .where(eq(schema.experiments.shareToken, token))
    .limit(1);
  const experiment = rows[0];
  if (!experiment || experiment.status !== "running") {
    throw new NotFoundError("Experiment not found or not running.");
  }
  const variants = await db
    .select()
    .from(schema.experimentVariants)
    .where(eq(schema.experimentVariants.experimentId, experiment.id))
    .orderBy(asc(schema.experimentVariants.label));
  return { experiment, variants };
}

/** Weighted random pick — assignment stickiness comes from the visitor cookie. */
export function pickWeightedVariant<T extends { weight: number }>(variants: T[]): T {
  const total = variants.reduce((acc, v) => acc + v.weight, 0);
  let roll = Math.random() * total;
  for (const v of variants) {
    roll -= v.weight;
    if (roll <= 0) return v;
  }
  return variants[variants.length - 1];
}

/** Public render data for one assigned variant (experiment preview page). */
export async function getVariantForRender(token: string, label: string) {
  const { experiment, variants } = await getRunningExperimentByToken(token);
  const variant = variants.find((v) => v.label === label.toUpperCase());
  if (!variant) throw new NotFoundError("Variant not found.");

  const rows = await db
    .select({
      version: schema.draftVersions,
      brandName: schema.brands.name,
      orgSettings: schema.organizations.settings,
      draftBrandId: schema.advertorialDrafts.brandId,
      draftNodeId: schema.advertorialDrafts.productNodeId,
    })
    .from(schema.draftVersions)
    .innerJoin(
      schema.advertorialDrafts,
      eq(schema.advertorialDrafts.id, schema.draftVersions.draftId),
    )
    .innerJoin(schema.brands, eq(schema.brands.id, schema.advertorialDrafts.brandId))
    .innerJoin(
      schema.organizations,
      eq(schema.organizations.id, schema.draftVersions.orgId),
    )
    .where(eq(schema.draftVersions.id, variant.versionId))
    .limit(1);
  if (!rows[0]) throw new NotFoundError("Variant version not found.");

  const trackingKey = rows[0].orgSettings["trackingKey"];
  return {
    experiment,
    variant,
    version: rows[0].version,
    brandName: rows[0].brandName,
    brandId: rows[0].draftBrandId,
    productNodeId: rows[0].draftNodeId,
    trackingKey: typeof trackingKey === "string" ? trackingKey : null,
  };
}

/** Job handler: evaluate one experiment (enqueued by the cron sweep or UI). */
export const experimentEvaluateHandler = async (
  payload: Record<string, unknown>,
  jobCtx: { orgId: string; jobId: string },
) => {
  const experimentId = String(payload.experimentId ?? "");
  if (!experimentId) throw new Error("experiment_evaluate requires experimentId");
  return evaluateExperiment(jobCtx.orgId, experimentId);
};

/** Running auto-conclude experiments not evaluated in the last N minutes. */
export async function findExperimentsDueForEvaluation(staleMinutes = 10) {
  const cutoff = new Date(Date.now() - staleMinutes * 60_000);
  const rows = await db
    .select({
      id: schema.experiments.id,
      orgId: schema.experiments.orgId,
      evaluatedAt: schema.experiments.evaluatedAt,
    })
    .from(schema.experiments)
    .where(
      and(
        eq(schema.experiments.status, "running"),
        eq(schema.experiments.autoConclude, true),
      ),
    );
  return rows.filter((r) => !r.evaluatedAt || r.evaluatedAt < cutoff);
}
