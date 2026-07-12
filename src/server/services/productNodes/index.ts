import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import { requireActiveOrgAccess } from "@/server/services/access";
import {
  requirePermission,
  type AuthCtx,
} from "@/server/auth/permissions";
import { audit } from "@/server/services/audit";
import { ConflictError, NotFoundError } from "@/server/lib/errors";
import { getBrand } from "@/server/services/brands";
import {
  parseAngles,
  parseObjections,
  parseOffers,
  parseProofPoints,
  parseSpecs,
  type ProductNodeInput,
} from "@/shared/schemas/inputs";

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "node"
  );
}

export async function listProductNodes(ctx: AuthCtx, brandId?: string) {
  requirePermission(ctx, "brands:read");
  const conditions = [eq(schema.productNodes.orgId, ctx.orgId)];
  if (brandId) conditions.push(eq(schema.productNodes.brandId, brandId));
  return db
    .select({
      node: schema.productNodes,
      brandName: schema.brands.name,
    })
    .from(schema.productNodes)
    .innerJoin(
      schema.brands,
      eq(schema.brands.id, schema.productNodes.brandId),
    )
    .where(and(...conditions))
    .orderBy(asc(schema.productNodes.name));
}

export async function getProductNode(ctx: AuthCtx, nodeId: string) {
  requirePermission(ctx, "brands:read");
  const rows = await db
    .select()
    .from(schema.productNodes)
    .where(
      and(
        eq(schema.productNodes.id, nodeId),
        eq(schema.productNodes.orgId, ctx.orgId),
      ),
    )
    .limit(1);
  if (!rows[0]) throw new NotFoundError("Product node not found.");
  return rows[0];
}

export async function createProductNode(ctx: AuthCtx, input: ProductNodeInput) {
  requirePermission(ctx, "nodes:write");
  await requireActiveOrgAccess(ctx.orgId);
  await getBrand(ctx, input.brandId); // org-scope check on the parent

  const slug = slugify(input.name);
  const dupe = await db
    .select({ id: schema.productNodes.id })
    .from(schema.productNodes)
    .where(
      and(
        eq(schema.productNodes.brandId, input.brandId),
        eq(schema.productNodes.slug, slug),
      ),
    )
    .limit(1);
  if (dupe.length > 0) {
    throw new ConflictError(
      "A node with a similar name already exists on this brand.",
    );
  }

  const [node] = await db
    .insert(schema.productNodes)
    .values({
      orgId: ctx.orgId,
      brandId: input.brandId,
      name: input.name.trim(),
      slug,
      description: input.description,
      productData: {
        priceRange: input.priceRange || undefined,
        specs: parseSpecs(input.specsText),
      },
      objections: parseObjections(input.objectionsText),
      proofPoints: parseProofPoints(input.proofPointsText),
      angles: parseAngles(input.anglesText),
      offers: parseOffers(input.offersText),
      researchNotes: input.researchNotes,
      createdBy: ctx.userId,
    })
    .returning();

  await audit(ctx, "product_node.created", {
    entityType: "product_node",
    entityId: node.id,
    metadata: { name: node.name, brandId: input.brandId },
  });
  return node;
}

export async function updateProductNode(
  ctx: AuthCtx,
  nodeId: string,
  input: Omit<ProductNodeInput, "brandId">,
) {
  requirePermission(ctx, "nodes:write");
  await requireActiveOrgAccess(ctx.orgId);
  const existing = await getProductNode(ctx, nodeId);

  const [node] = await db
    .update(schema.productNodes)
    .set({
      name: input.name.trim(),
      description: input.description,
      productData: {
        ...existing.productData,
        priceRange: input.priceRange || undefined,
        specs: parseSpecs(input.specsText),
      },
      objections: parseObjections(input.objectionsText),
      proofPoints: parseProofPoints(input.proofPointsText),
      angles: parseAngles(input.anglesText),
      offers: parseOffers(input.offersText),
      researchNotes: input.researchNotes,
    })
    .where(
      and(
        eq(schema.productNodes.id, nodeId),
        eq(schema.productNodes.orgId, ctx.orgId),
      ),
    )
    .returning();

  await audit(ctx, "product_node.updated", {
    entityType: "product_node",
    entityId: nodeId,
    metadata: { name: node.name },
  });
  return node;
}

export async function archiveProductNode(ctx: AuthCtx, nodeId: string) {
  requirePermission(ctx, "nodes:write");
  await requireActiveOrgAccess(ctx.orgId);
  await getProductNode(ctx, nodeId);
  await db
    .update(schema.productNodes)
    .set({ status: "archived" })
    .where(
      and(
        eq(schema.productNodes.id, nodeId),
        eq(schema.productNodes.orgId, ctx.orgId),
      ),
    );
  await audit(ctx, "product_node.archived", {
    entityType: "product_node",
    entityId: nodeId,
  });
}
