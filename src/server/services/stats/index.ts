import { and, count, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import type { AuthCtx } from "@/server/auth/permissions";

export async function getOverviewStats(ctx: AuthCtx) {
  const [brandCount] = await db
    .select({ n: count() })
    .from(schema.brands)
    .where(
      and(eq(schema.brands.orgId, ctx.orgId), eq(schema.brands.status, "active")),
    );
  const [nodeCount] = await db
    .select({ n: count() })
    .from(schema.productNodes)
    .where(
      and(
        eq(schema.productNodes.orgId, ctx.orgId),
        eq(schema.productNodes.status, "active"),
      ),
    );
  const [draftCount] = await db
    .select({ n: count() })
    .from(schema.advertorialDrafts)
    .where(eq(schema.advertorialDrafts.orgId, ctx.orgId));
  const [pendingReview] = await db
    .select({ n: count() })
    .from(schema.advertorialDrafts)
    .where(
      and(
        eq(schema.advertorialDrafts.orgId, ctx.orgId),
        eq(schema.advertorialDrafts.status, "sent_for_review"),
      ),
    );
  const [inDesign] = await db
    .select({ n: count() })
    .from(schema.advertorialDrafts)
    .where(
      and(
        eq(schema.advertorialDrafts.orgId, ctx.orgId),
        inArray(schema.advertorialDrafts.status, [
          "approved",
          "approved_for_design",
          "sent_to_design",
        ]),
      ),
    );

  const recentActivity = await db
    .select()
    .from(schema.auditLogs)
    .where(eq(schema.auditLogs.orgId, ctx.orgId))
    .orderBy(desc(schema.auditLogs.createdAt))
    .limit(8);

  const recentDrafts = await db
    .select({
      id: schema.advertorialDrafts.id,
      title: schema.advertorialDrafts.title,
      status: schema.advertorialDrafts.status,
      updatedAt: schema.advertorialDrafts.updatedAt,
      brandName: schema.brands.name,
    })
    .from(schema.advertorialDrafts)
    .innerJoin(
      schema.brands,
      eq(schema.brands.id, schema.advertorialDrafts.brandId),
    )
    .where(eq(schema.advertorialDrafts.orgId, ctx.orgId))
    .orderBy(desc(schema.advertorialDrafts.updatedAt))
    .limit(6);

  return {
    brands: brandCount.n,
    nodes: nodeCount.n,
    drafts: draftCount.n,
    pendingReview: pendingReview.n,
    inDesign: inDesign.n,
    recentActivity,
    recentDrafts,
  };
}
