import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import { requireActiveOrgAccess } from "@/server/services/access";
import {
  requirePermission,
  type AuthCtx,
} from "@/server/auth/permissions";
import { audit } from "@/server/services/audit";
import { ConflictError, NotFoundError } from "@/server/lib/errors";
import {
  parseCompetitors,
  parsePersonas,
  type BrandInput,
} from "@/shared/schemas/inputs";

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "brand"
  );
}

export async function listBrands(ctx: AuthCtx) {
  requirePermission(ctx, "brands:read");
  return db
    .select()
    .from(schema.brands)
    .where(eq(schema.brands.orgId, ctx.orgId))
    .orderBy(asc(schema.brands.name));
}

export async function getBrand(ctx: AuthCtx, brandId: string) {
  requirePermission(ctx, "brands:read");
  const rows = await db
    .select()
    .from(schema.brands)
    .where(
      and(eq(schema.brands.id, brandId), eq(schema.brands.orgId, ctx.orgId)),
    )
    .limit(1);
  if (!rows[0]) throw new NotFoundError("Brand not found.");
  return rows[0];
}

export async function createBrand(ctx: AuthCtx, input: BrandInput) {
  requirePermission(ctx, "brands:write");
  await requireActiveOrgAccess(ctx.orgId);

  const slug = slugify(input.name);
  const dupe = await db
    .select({ id: schema.brands.id })
    .from(schema.brands)
    .where(
      and(eq(schema.brands.orgId, ctx.orgId), eq(schema.brands.slug, slug)),
    )
    .limit(1);
  if (dupe.length > 0) {
    throw new ConflictError("A brand with a similar name already exists.");
  }

  const [brand] = await db
    .insert(schema.brands)
    .values({
      orgId: ctx.orgId,
      name: input.name.trim(),
      slug,
      website: input.website || null,
      shopifyStoreUrl: input.shopifyStoreUrl || null,
      brandVoice: input.brandVoice,
      complianceRules: input.complianceRules,
      targetPersonas: parsePersonas(input.personasText),
      competitorList: parseCompetitors(input.competitorsText),
      createdBy: ctx.userId,
    })
    .returning();

  await audit(ctx, "brand.created", {
    entityType: "brand",
    entityId: brand.id,
    metadata: { name: brand.name },
  });
  return brand;
}

export async function updateBrand(
  ctx: AuthCtx,
  brandId: string,
  input: BrandInput,
) {
  requirePermission(ctx, "brands:write");
  await requireActiveOrgAccess(ctx.orgId);
  const existing = await getBrand(ctx, brandId);

  const complianceChanged =
    existing.complianceRules !== input.complianceRules;

  const [brand] = await db
    .update(schema.brands)
    .set({
      name: input.name.trim(),
      website: input.website || null,
      shopifyStoreUrl: input.shopifyStoreUrl || null,
      brandVoice: input.brandVoice,
      complianceRules: input.complianceRules,
      targetPersonas: parsePersonas(input.personasText),
      competitorList: parseCompetitors(input.competitorsText),
    })
    .where(
      and(eq(schema.brands.id, brandId), eq(schema.brands.orgId, ctx.orgId)),
    )
    .returning();

  await audit(ctx, "brand.updated", {
    entityType: "brand",
    entityId: brandId,
    metadata: { name: brand.name },
  });
  if (complianceChanged) {
    // Compliance rule changes are independently audit-worthy (spec §Module 13).
    await audit(ctx, "brand.compliance_rules_changed", {
      entityType: "brand",
      entityId: brandId,
      metadata: {
        before: existing.complianceRules.slice(0, 2000),
        after: input.complianceRules.slice(0, 2000),
      },
    });
  }
  return brand;
}

export async function archiveBrand(ctx: AuthCtx, brandId: string) {
  requirePermission(ctx, "brands:write");
  await requireActiveOrgAccess(ctx.orgId);
  await getBrand(ctx, brandId);
  await db
    .update(schema.brands)
    .set({ status: "archived" })
    .where(
      and(eq(schema.brands.id, brandId), eq(schema.brands.orgId, ctx.orgId)),
    );
  await audit(ctx, "brand.archived", { entityType: "brand", entityId: brandId });
}
