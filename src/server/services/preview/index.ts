import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import { randomToken } from "@/server/lib/crypto";
import { NotFoundError } from "@/server/lib/errors";

/**
 * Tokenized draft previews (Module: preview-ready advertorial pages).
 * The share token is an unguessable capability URL — safe to hand to a
 * reviewer without a dashboard login. Never lists or enumerates drafts.
 */

export async function ensureShareToken(draftId: string): Promise<string> {
  const rows = await db
    .select({ shareToken: schema.advertorialDrafts.shareToken })
    .from(schema.advertorialDrafts)
    .where(eq(schema.advertorialDrafts.id, draftId))
    .limit(1);
  if (!rows[0]) throw new NotFoundError("Draft not found.");
  if (rows[0].shareToken) return rows[0].shareToken;

  const token = randomToken(18);
  await db
    .update(schema.advertorialDrafts)
    .set({ shareToken: token })
    .where(eq(schema.advertorialDrafts.id, draftId));
  return token;
}

/** Public lookup by token — returns draft, latest version, and tracking config. */
export async function getPreviewByToken(token: string) {
  if (!token || token.length < 10 || token.length > 64) {
    throw new NotFoundError("Preview not found.");
  }
  const rows = await db
    .select({
      draft: schema.advertorialDrafts,
      brandName: schema.brands.name,
      nodeName: schema.productNodes.name,
      orgSettings: schema.organizations.settings,
    })
    .from(schema.advertorialDrafts)
    .innerJoin(schema.brands, eq(schema.brands.id, schema.advertorialDrafts.brandId))
    .innerJoin(
      schema.productNodes,
      eq(schema.productNodes.id, schema.advertorialDrafts.productNodeId),
    )
    .innerJoin(
      schema.organizations,
      eq(schema.organizations.id, schema.advertorialDrafts.orgId),
    )
    .where(eq(schema.advertorialDrafts.shareToken, token))
    .limit(1);
  const row = rows[0];
  if (!row || row.draft.status === "archived") {
    throw new NotFoundError("Preview not found.");
  }

  const versions = await db
    .select()
    .from(schema.draftVersions)
    .where(
      and(
        eq(schema.draftVersions.draftId, row.draft.id),
        eq(schema.draftVersions.orgId, row.draft.orgId),
      ),
    )
    .orderBy(desc(schema.draftVersions.version))
    .limit(1);
  if (!versions[0]) throw new NotFoundError("Preview not found.");

  const trackingKey = row.orgSettings["trackingKey"];
  return {
    draft: row.draft,
    version: versions[0],
    brandName: row.brandName,
    nodeName: row.nodeName,
    trackingKey: typeof trackingKey === "string" ? trackingKey : null,
  };
}
