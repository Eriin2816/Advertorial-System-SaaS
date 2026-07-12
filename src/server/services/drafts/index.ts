import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import { requireActiveOrgAccess } from "@/server/services/access";
import {
  hasPermission,
  requirePermission,
  type AuthCtx,
  type Permission,
} from "@/server/auth/permissions";
import { audit } from "@/server/services/audit";
import { ForbiddenError, NotFoundError } from "@/server/lib/errors";
import type { DraftStatus } from "@/shared/types";
import { assertTransition } from "./stateMachine";

export async function listDrafts(
  ctx: AuthCtx,
  filter: { status?: DraftStatus | DraftStatus[]; brandId?: string } = {},
) {
  requirePermission(ctx, "drafts:read");
  const conditions = [eq(schema.advertorialDrafts.orgId, ctx.orgId)];
  if (filter.brandId) {
    conditions.push(eq(schema.advertorialDrafts.brandId, filter.brandId));
  }
  if (filter.status) {
    const statuses = Array.isArray(filter.status)
      ? filter.status
      : [filter.status];
    if (statuses.length === 1) {
      conditions.push(eq(schema.advertorialDrafts.status, statuses[0]));
    } else if (statuses.length > 1) {
      const { inArray } = await import("drizzle-orm");
      conditions.push(inArray(schema.advertorialDrafts.status, statuses));
    }
  }
  return db
    .select({
      draft: schema.advertorialDrafts,
      brandName: schema.brands.name,
      nodeName: schema.productNodes.name,
    })
    .from(schema.advertorialDrafts)
    .innerJoin(
      schema.brands,
      eq(schema.brands.id, schema.advertorialDrafts.brandId),
    )
    .innerJoin(
      schema.productNodes,
      eq(schema.productNodes.id, schema.advertorialDrafts.productNodeId),
    )
    .where(and(...conditions))
    .orderBy(desc(schema.advertorialDrafts.updatedAt));
}

export async function getDraftWithVersions(ctx: AuthCtx, draftId: string) {
  requirePermission(ctx, "drafts:read");
  const rows = await db
    .select({
      draft: schema.advertorialDrafts,
      brandName: schema.brands.name,
      nodeName: schema.productNodes.name,
    })
    .from(schema.advertorialDrafts)
    .innerJoin(
      schema.brands,
      eq(schema.brands.id, schema.advertorialDrafts.brandId),
    )
    .innerJoin(
      schema.productNodes,
      eq(schema.productNodes.id, schema.advertorialDrafts.productNodeId),
    )
    .where(
      and(
        eq(schema.advertorialDrafts.id, draftId),
        eq(schema.advertorialDrafts.orgId, ctx.orgId),
      ),
    )
    .limit(1);
  if (!rows[0]) throw new NotFoundError("Draft not found.");

  const versions = await db
    .select()
    .from(schema.draftVersions)
    .where(eq(schema.draftVersions.draftId, draftId))
    .orderBy(desc(schema.draftVersions.version));

  const approvals = await db
    .select()
    .from(schema.approvals)
    .where(eq(schema.approvals.draftId, draftId))
    .orderBy(desc(schema.approvals.createdAt));

  return { ...rows[0], versions, approvals };
}

/** Permission required to move a draft INTO each status. */
const TRANSITION_PERMISSIONS: Record<DraftStatus, Permission> = {
  draft_generated: "drafts:generate",
  sent_for_review: "drafts:send_for_review",
  approved: "drafts:review",
  rejected: "drafts:review",
  revision_requested: "drafts:review",
  revised: "drafts:generate",
  approved_for_design: "design:manage",
  sent_to_design: "design:manage",
  ready_for_shopify: "publishing:manage",
  published: "publishing:manage",
  archived: "drafts:generate",
};

export async function transitionDraft(
  ctx: AuthCtx,
  draftId: string,
  to: DraftStatus,
) {
  const perm = TRANSITION_PERMISSIONS[to];
  if (!hasPermission(ctx.role, perm)) {
    throw new ForbiddenError(
      `Your role can't move drafts to "${to.replaceAll("_", " ")}".`,
    );
  }
  await requireActiveOrgAccess(ctx.orgId);

  const rows = await db
    .select()
    .from(schema.advertorialDrafts)
    .where(
      and(
        eq(schema.advertorialDrafts.id, draftId),
        eq(schema.advertorialDrafts.orgId, ctx.orgId),
      ),
    )
    .limit(1);
  const draft = rows[0];
  if (!draft) throw new NotFoundError("Draft not found.");

  assertTransition(draft.status, to);

  await db
    .update(schema.advertorialDrafts)
    .set({ status: to })
    .where(eq(schema.advertorialDrafts.id, draftId));

  await audit(ctx, `draft.status_changed`, {
    entityType: "draft",
    entityId: draftId,
    metadata: { from: draft.status, to, title: draft.title },
  });

  return { ...draft, status: to };
}
