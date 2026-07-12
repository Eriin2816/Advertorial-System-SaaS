import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import { requireActiveOrgAccess } from "@/server/services/access";
import {
  requirePermission,
  type AuthCtx,
} from "@/server/auth/permissions";
import { audit } from "@/server/services/audit";
import { NotFoundError, ValidationError } from "@/server/lib/errors";
import { getBrand } from "@/server/services/brands";
import { SENSITIVE_CLAIM_CATEGORIES, type ClaimCategory } from "@/shared/types";
import type { ClaimInput } from "@/shared/schemas/inputs";

/** Sensitive categories always carry at least "high" risk (spec §Module 7). */
export function riskForCategory(
  category: ClaimCategory,
  type: "approved" | "restricted",
): "low" | "medium" | "high" | "critical" {
  if (SENSITIVE_CLAIM_CATEGORIES.includes(category)) {
    return type === "restricted" ? "critical" : "high";
  }
  return type === "restricted" ? "medium" : "low";
}

export async function listClaims(
  ctx: AuthCtx,
  filter: { brandId?: string; type?: "approved" | "restricted" } = {},
) {
  requirePermission(ctx, "brands:read");
  const conditions = [
    eq(schema.claims.orgId, ctx.orgId),
    eq(schema.claims.status, "active"),
  ];
  if (filter.brandId) conditions.push(eq(schema.claims.brandId, filter.brandId));
  if (filter.type) conditions.push(eq(schema.claims.type, filter.type));
  return db
    .select({
      claim: schema.claims,
      brandName: schema.brands.name,
    })
    .from(schema.claims)
    .innerJoin(schema.brands, eq(schema.brands.id, schema.claims.brandId))
    .where(and(...conditions))
    .orderBy(asc(schema.claims.type), asc(schema.claims.createdAt));
}

export async function createClaim(ctx: AuthCtx, input: ClaimInput) {
  requirePermission(ctx, "claims:write");
  await requireActiveOrgAccess(ctx.orgId);
  await getBrand(ctx, input.brandId);

  if (input.type === "approved" && !input.substantiation.trim()) {
    throw new ValidationError(
      "Approved claims require substantiation (proof or source).",
    );
  }

  const [claim] = await db
    .insert(schema.claims)
    .values({
      orgId: ctx.orgId,
      brandId: input.brandId,
      productNodeId: input.productNodeId || null,
      type: input.type,
      text: input.text.trim(),
      category: input.category,
      riskLevel: riskForCategory(input.category, input.type),
      substantiation: input.substantiation || null,
      notes: input.notes || null,
      createdBy: ctx.userId,
    })
    .returning();

  await audit(ctx, `claim.${input.type}_created`, {
    entityType: "claim",
    entityId: claim.id,
    metadata: {
      text: claim.text.slice(0, 200),
      category: claim.category,
      riskLevel: claim.riskLevel,
    },
  });
  return claim;
}

export async function archiveClaim(ctx: AuthCtx, claimId: string) {
  requirePermission(ctx, "claims:write");
  await requireActiveOrgAccess(ctx.orgId);
  const rows = await db
    .select()
    .from(schema.claims)
    .where(
      and(eq(schema.claims.id, claimId), eq(schema.claims.orgId, ctx.orgId)),
    )
    .limit(1);
  if (!rows[0]) throw new NotFoundError("Claim not found.");

  await db
    .update(schema.claims)
    .set({ status: "archived" })
    .where(
      and(eq(schema.claims.id, claimId), eq(schema.claims.orgId, ctx.orgId)),
    );
  await audit(ctx, "claim.archived", {
    entityType: "claim",
    entityId: claimId,
    metadata: { text: rows[0].text.slice(0, 200), type: rows[0].type },
  });
}
