import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import { requireActiveOrgAccess } from "@/server/services/access";
import {
  requirePermission,
  type AuthCtx,
} from "@/server/auth/permissions";
import { audit } from "@/server/services/audit";
import { getBrand } from "@/server/services/brands";
import { runJobNow } from "@/server/services/jobs";
import {
  shopifyForOrg,
  shopifyGet,
  nextPageInfo,
} from "@/server/integrations/shopify/client";
import { IntegrationError } from "@/server/lib/errors";
import type { JobHandler } from "@/server/services/jobs";

interface ShopifyProductPayload {
  id: number;
  title: string;
  handle: string;
  status: string;
  product_type: string;
  vendor: string;
  body_html: string | null;
  variants: { price: string; title: string; sku: string | null }[];
  images: { src: string }[];
}

const MAX_PAGES = 4; // 4 × 100 = up to 400 products per sync

/** Job handler: pull products into the cache table for one brand. */
export const shopifySyncHandler: JobHandler = async (payload, { orgId }) => {
  const brandId = String(payload.brandId ?? "");
  if (!brandId) throw new Error("shopify_sync requires brandId");

  const cfg = await shopifyForOrg(orgId);
  if (!cfg) {
    throw new IntegrationError(
      "Shopify isn't configured — add a store domain and Admin API token in Integrations.",
    );
  }

  let pageInfo: string | null = null;
  let synced = 0;

  for (let page = 0; page < MAX_PAGES; page++) {
    const params: Record<string, string> = { limit: "100" };
    if (pageInfo) params.page_info = pageInfo;
    else params.status = "active";

    const { body, linkHeader } = await shopifyGet<{
      products: ShopifyProductPayload[];
    }>(cfg, "products.json", params);

    for (const p of body.products) {
      const prices = p.variants.map((v) => Number(v.price)).filter(Number.isFinite);
      const values = {
        orgId,
        brandId,
        shopifyId: String(p.id),
        title: p.title,
        handle: p.handle,
        productStatus: p.status,
        productType: p.product_type || null,
        vendor: p.vendor || null,
        priceMin: prices.length ? String(Math.min(...prices)) : null,
        priceMax: prices.length ? String(Math.max(...prices)) : null,
        data: {
          description: (p.body_html ?? "").replace(/<[^>]+>/g, " ").slice(0, 2000),
          imageCount: p.images.length,
          firstImage: p.images[0]?.src ?? null,
          variants: p.variants.slice(0, 25).map((v) => ({
            title: v.title,
            price: v.price,
            sku: v.sku,
          })),
        },
        syncedAt: new Date(),
      };
      await db
        .insert(schema.shopifyProducts)
        .values(values)
        .onConflictDoUpdate({
          target: [schema.shopifyProducts.brandId, schema.shopifyProducts.shopifyId],
          set: values,
        });
      synced++;
    }

    pageInfo = nextPageInfo(linkHeader);
    if (!pageInfo) break;
  }

  // Summary counts for the report (cheap count endpoints).
  const [productCount, pageCount] = await Promise.all([
    shopifyGet<{ count: number }>(cfg, "products/count.json").then((r) => r.body.count),
    shopifyGet<{ count: number }>(cfg, "pages/count.json")
      .then((r) => r.body.count)
      .catch(() => null),
  ]);

  return {
    synced,
    storeProductCount: productCount,
    storePageCount: pageCount,
    themeAssetsNote:
      "REST Asset API is restricted for public apps; theme file access is planned for Phase 3 via GraphQL themeFilesUpsert (custom app, write_themes scope).",
  };
};

/** Interactive sync from the UI. */
export async function syncBrandProducts(ctx: AuthCtx, brandId: string) {
  requirePermission(ctx, "nodes:write");
  await requireActiveOrgAccess(ctx.orgId);
  await getBrand(ctx, brandId); // org scope check

  const job = await runJobNow({
    orgId: ctx.orgId,
    type: "shopify_sync",
    payload: { brandId },
    createdBy: ctx.userId,
  });

  await audit(ctx, "shopify.products_synced", {
    entityType: "brand",
    entityId: brandId,
    metadata: {
      jobId: job.id,
      status: job.status,
      result: job.result ?? null,
      error: job.error,
    },
  });

  if (job.status !== "succeeded") {
    throw new IntegrationError(job.error ?? "Shopify sync failed.");
  }
  return job.result as { synced: number; storeProductCount: number };
}

export async function listShopifyProducts(ctx: AuthCtx, brandId: string) {
  requirePermission(ctx, "brands:read");
  return db
    .select()
    .from(schema.shopifyProducts)
    .where(
      and(
        eq(schema.shopifyProducts.orgId, ctx.orgId),
        eq(schema.shopifyProducts.brandId, brandId),
      ),
    )
    .orderBy(desc(schema.shopifyProducts.syncedAt))
    .limit(200);
}
