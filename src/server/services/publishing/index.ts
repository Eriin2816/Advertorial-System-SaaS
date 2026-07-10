import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import {
  requirePermission,
  type AuthCtx,
} from "@/server/auth/permissions";
import { audit } from "@/server/services/audit";
import { getDraftWithVersions, transitionDraft } from "@/server/services/drafts";
import { recordInternalEvent } from "@/server/services/analytics";
import {
  shopifyForOrg,
  shopifyMutate,
} from "@/server/integrations/shopify/client";
import { renderPageHtml } from "./renderPageHtml";
import {
  IntegrationError,
  NotFoundError,
  ValidationError,
} from "@/server/lib/errors";

/**
 * Module 9 — Shopify publishing with a structural human gate:
 *  1. createDraftPage: page is created UNPUBLISHED on Shopify (safe).
 *  2. publishPage: separate, explicit human action — flips visibility and
 *     moves the draft to `published` through the state machine.
 *  3. unpublishPage: rollback — hides the page again; everything logged.
 */

interface ShopifyPagePayload {
  page: {
    id: number;
    title: string;
    handle: string;
    admin_graphql_api_id?: string;
  };
}

function logEntry(actor: string, action: string, detail?: string) {
  return { at: new Date().toISOString(), action, actor, detail };
}

export async function listShopifyPages(ctx: AuthCtx) {
  requirePermission(ctx, "drafts:read");
  return db
    .select({
      page: schema.shopifyPages,
      draftTitle: schema.advertorialDrafts.title,
      draftStatus: schema.advertorialDrafts.status,
      brandName: schema.brands.name,
    })
    .from(schema.shopifyPages)
    .innerJoin(
      schema.advertorialDrafts,
      eq(schema.advertorialDrafts.id, schema.shopifyPages.draftId),
    )
    .innerJoin(schema.brands, eq(schema.brands.id, schema.shopifyPages.brandId))
    .where(eq(schema.shopifyPages.orgId, ctx.orgId))
    .orderBy(desc(schema.shopifyPages.updatedAt));
}

async function getPageRecord(ctx: AuthCtx, pageRecordId: string) {
  const rows = await db
    .select()
    .from(schema.shopifyPages)
    .where(
      and(
        eq(schema.shopifyPages.id, pageRecordId),
        eq(schema.shopifyPages.orgId, ctx.orgId),
      ),
    )
    .limit(1);
  if (!rows[0]) throw new NotFoundError("Shopify page record not found.");
  return rows[0];
}

/** Step 1 — create the page on Shopify as a hidden draft. */
export async function createDraftPage(ctx: AuthCtx, draftId: string) {
  requirePermission(ctx, "publishing:manage");

  const { draft, brandName, versions } = await getDraftWithVersions(ctx, draftId);
  if (draft.status !== "ready_for_shopify") {
    throw new ValidationError(
      "Only drafts in “ready for shopify” can be prepared as pages.",
    );
  }
  const version = versions[0];

  const cfg = await shopifyForOrg(ctx.orgId);
  if (!cfg) {
    throw new IntegrationError(
      "Shopify isn't configured — add a store domain and Admin API token in Integrations.",
    );
  }

  const html = renderPageHtml({ content: version.content, brandName });
  const result = await shopifyMutate<ShopifyPagePayload>(cfg, "POST", "pages.json", {
    page: {
      title: version.content.title,
      body_html: html,
      published: false, // structural safety: never visible at creation
    },
  });

  const [record] = await db
    .insert(schema.shopifyPages)
    .values({
      orgId: ctx.orgId,
      brandId: draft.brandId,
      draftId: draft.id,
      versionId: version.id,
      shopifyPageId: String(result.page.id),
      handle: result.page.handle,
      title: result.page.title,
      status: "draft_created",
      storeDomain: cfg.storeDomain,
      log: [
        logEntry(ctx.email, "draft_page_created", `Shopify page ${result.page.id} (hidden)`),
      ],
      createdBy: ctx.userId,
    })
    .returning();

  await audit(ctx, "shopify.page_created", {
    entityType: "shopify_page",
    entityId: record.id,
    metadata: { draftId, shopifyPageId: record.shopifyPageId, handle: record.handle },
  });

  return record;
}

/** Step 2 — the explicit human publish action (spec's publish approval). */
export async function publishPage(ctx: AuthCtx, pageRecordId: string) {
  requirePermission(ctx, "publishing:manage");
  const record = await getPageRecord(ctx, pageRecordId);
  if (record.status !== "draft_created" && record.status !== "unpublished") {
    throw new ValidationError("This page can't be published from its current state.");
  }
  const cfg = await shopifyForOrg(ctx.orgId);
  if (!cfg) throw new IntegrationError("Shopify isn't configured.");

  await shopifyMutate(cfg, "PUT", `pages/${record.shopifyPageId}.json`, {
    page: { id: Number(record.shopifyPageId), published: true },
  });

  await db
    .update(schema.shopifyPages)
    .set({
      status: "published",
      publishedAt: new Date(),
      error: null,
      log: [...record.log, logEntry(ctx.email, "published")],
    })
    .where(eq(schema.shopifyPages.id, record.id));

  // Move the draft through the state machine (permission re-checked inside).
  const draftRows = await db
    .select({ status: schema.advertorialDrafts.status })
    .from(schema.advertorialDrafts)
    .where(eq(schema.advertorialDrafts.id, record.draftId))
    .limit(1);
  if (draftRows[0]?.status === "ready_for_shopify") {
    await transitionDraft(ctx, record.draftId, "published");
  }

  await audit(ctx, "shopify.page_published", {
    entityType: "shopify_page",
    entityId: record.id,
    metadata: { shopifyPageId: record.shopifyPageId, handle: record.handle },
  });
  await recordInternalEvent(ctx.orgId, "page_published", {
    draftId: record.draftId,
    brandId: record.brandId,
  });

  return { liveUrl: `https://${record.storeDomain}/pages/${record.handle}` };
}

/** Rollback — hide the page on Shopify again (spec's rollback plan). */
export async function unpublishPage(ctx: AuthCtx, pageRecordId: string) {
  requirePermission(ctx, "publishing:manage");
  const record = await getPageRecord(ctx, pageRecordId);
  if (record.status !== "published") {
    throw new ValidationError("Only published pages can be unpublished.");
  }
  const cfg = await shopifyForOrg(ctx.orgId);
  if (!cfg) throw new IntegrationError("Shopify isn't configured.");

  await shopifyMutate(cfg, "PUT", `pages/${record.shopifyPageId}.json`, {
    page: { id: Number(record.shopifyPageId), published: false },
  });

  await db
    .update(schema.shopifyPages)
    .set({
      status: "unpublished",
      unpublishedAt: new Date(),
      log: [...record.log, logEntry(ctx.email, "unpublished", "rollback — page hidden")],
    })
    .where(eq(schema.shopifyPages.id, record.id));

  await audit(ctx, "shopify.page_unpublished", {
    entityType: "shopify_page",
    entityId: record.id,
    metadata: { shopifyPageId: record.shopifyPageId, reason: "manual rollback" },
  });
}
