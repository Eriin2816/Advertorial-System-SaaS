import { and, count, countDistinct, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/server/db/client";
import { requireActiveOrgAccess } from "@/server/services/access";
import {
  requirePermission,
  type AuthCtx,
} from "@/server/auth/permissions";
import { audit } from "@/server/services/audit";
import { randomToken } from "@/server/lib/crypto";
import { NotFoundError, ValidationError } from "@/server/lib/errors";
import { ANALYTICS_EVENTS } from "@/shared/types";

/** Payload contract for POST /api/analytics/track (size-capped, schema-validated). */
export const trackEventSchema = z.object({
  event: z.enum(ANALYTICS_EVENTS),
  sessionId: z.string().min(1).max(100),
  visitorId: z.string().min(1).max(100),
  url: z.string().max(2000).optional(),
  referrer: z.string().max(2000).optional(),
  utm: z
    .object({
      source: z.string().max(200).optional(),
      medium: z.string().max(200).optional(),
      campaign: z.string().max(200).optional(),
      content: z.string().max(200).optional(),
      term: z.string().max(200).optional(),
    })
    .optional(),
  brandId: z.string().uuid().optional(),
  productNodeId: z.string().uuid().optional(),
  draftId: z.string().uuid().optional(),
  variantId: z.string().uuid().optional(),
  properties: z.record(z.string(), z.unknown()).optional(),
});
export type TrackEventInput = z.infer<typeof trackEventSchema>;

/** Org-scoped write key for the public ingest endpoint. */
export async function getOrCreateTrackingKey(ctx: AuthCtx): Promise<string> {
  requirePermission(ctx, "analytics:read");
  const [org] = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.id, ctx.orgId))
    .limit(1);
  if (!org) throw new NotFoundError("Organization not found.");

  const existing = org.settings["trackingKey"];
  if (typeof existing === "string" && existing.length > 0) return existing;

  requirePermission(ctx, "org:manage");
  const key = `dak_${randomToken(24)}`;
  await db
    .update(schema.organizations)
    .set({ settings: { ...org.settings, trackingKey: key } })
    .where(eq(schema.organizations.id, ctx.orgId));
  await audit(ctx, "analytics.tracking_key_created", {
    entityType: "organization",
    entityId: ctx.orgId,
  });
  return key;
}

/** Resolve org by tracking key and insert the event (public ingest path). */
export async function ingestEvent(trackingKey: string, input: TrackEventInput) {
  if (!trackingKey.startsWith("dak_") || trackingKey.length > 100) {
    throw new ValidationError("Invalid tracking key.");
  }
  const orgs = await db
    .select({ id: schema.organizations.id })
    .from(schema.organizations)
    .where(
      sql`${schema.organizations.settings}->>'trackingKey' = ${trackingKey}`,
    )
    .limit(1);
  if (!orgs[0]) throw new ValidationError("Unknown tracking key.");
  // Expired/suspended orgs stop ingesting new reader events (write action);
  // existing analytics remain readable in the dashboard.
  await requireActiveOrgAccess(orgs[0].id);

  const propertiesJson = JSON.stringify(input.properties ?? {});
  if (propertiesJson.length > 8_000) {
    throw new ValidationError("Event properties too large.");
  }

  await db.insert(schema.analyticsEvents).values({
    orgId: orgs[0].id,
    brandId: input.brandId ?? null,
    productNodeId: input.productNodeId ?? null,
    draftId: input.draftId ?? null,
    eventName: input.event,
    sessionId: input.sessionId,
    visitorId: input.visitorId,
    url: input.url ?? null,
    referrer: input.referrer ?? null,
    utm: input.utm ?? null,
    variantId: input.variantId ?? null,
    properties: input.properties ?? {},
  });
}

/** Internal pipeline events (approval_submitted, page_published, …). */
export async function recordInternalEvent(
  orgId: string,
  eventName: (typeof ANALYTICS_EVENTS)[number],
  refs: { draftId?: string; brandId?: string; productNodeId?: string } = {},
) {
  await db.insert(schema.analyticsEvents).values({
    orgId,
    eventName,
    sessionId: "internal",
    visitorId: "internal",
    brandId: refs.brandId ?? null,
    productNodeId: refs.productNodeId ?? null,
    draftId: refs.draftId ?? null,
    properties: {},
  });
}

export async function getEventSummary(ctx: AuthCtx, days = 30) {
  requirePermission(ctx, "analytics:read");
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const rows = await db
    .select({
      eventName: schema.analyticsEvents.eventName,
      n: count(),
    })
    .from(schema.analyticsEvents)
    .where(
      and(
        eq(schema.analyticsEvents.orgId, ctx.orgId),
        gte(schema.analyticsEvents.createdAt, since),
      ),
    )
    .groupBy(schema.analyticsEvents.eventName)
    .orderBy(desc(count()));
  return rows;
}

/* ── Phase 3: aggregations (internal module — Option B; OpenPanel is
      AGPL and used as concept reference only, no code copied) ─────────── */

export const FUNNEL_STEPS = [
  "advertorial_view",
  "scroll_50",
  "cta_click",
] as const;

/** Reader-facing funnel: unique sessions reaching each step (last N days). */
export async function getFunnel(ctx: AuthCtx, days = 30) {
  requirePermission(ctx, "analytics:read");
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const rows = await db
    .select({
      eventName: schema.analyticsEvents.eventName,
      sessions: countDistinct(schema.analyticsEvents.sessionId),
    })
    .from(schema.analyticsEvents)
    .where(
      and(
        eq(schema.analyticsEvents.orgId, ctx.orgId),
        gte(schema.analyticsEvents.createdAt, since),
        inArray(schema.analyticsEvents.eventName, [...FUNNEL_STEPS]),
      ),
    )
    .groupBy(schema.analyticsEvents.eventName);

  const bySt = new Map(rows.map((r) => [r.eventName, Number(r.sessions)]));
  return FUNNEL_STEPS.map((step) => ({
    step,
    sessions: bySt.get(step) ?? 0,
  }));
}

/**
 * Landing-page performance per draft (spec: "landing page performance score").
 * Score = CTA click-through of viewing sessions (0–100), measured, never invented.
 */
export async function getDraftPerformance(ctx: AuthCtx, days = 30) {
  requirePermission(ctx, "analytics:read");
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const rows = await db
    .select({
      draftId: schema.analyticsEvents.draftId,
      eventName: schema.analyticsEvents.eventName,
      sessions: countDistinct(schema.analyticsEvents.sessionId),
    })
    .from(schema.analyticsEvents)
    .where(
      and(
        eq(schema.analyticsEvents.orgId, ctx.orgId),
        gte(schema.analyticsEvents.createdAt, since),
        inArray(schema.analyticsEvents.eventName, [...FUNNEL_STEPS]),
        sql`${schema.analyticsEvents.draftId} IS NOT NULL`,
      ),
    )
    .groupBy(schema.analyticsEvents.draftId, schema.analyticsEvents.eventName);

  const byDraft = new Map<
    string,
    { views: number; scroll50: number; ctaClicks: number }
  >();
  for (const r of rows) {
    if (!r.draftId) continue;
    const entry =
      byDraft.get(r.draftId) ?? { views: 0, scroll50: 0, ctaClicks: 0 };
    const n = Number(r.sessions);
    if (r.eventName === "advertorial_view") entry.views = n;
    if (r.eventName === "scroll_50") entry.scroll50 = n;
    if (r.eventName === "cta_click") entry.ctaClicks = n;
    byDraft.set(r.draftId, entry);
  }
  if (byDraft.size === 0) return [];

  const drafts = await db
    .select({
      id: schema.advertorialDrafts.id,
      title: schema.advertorialDrafts.title,
      status: schema.advertorialDrafts.status,
      brandName: schema.brands.name,
      nodeName: schema.productNodes.name,
    })
    .from(schema.advertorialDrafts)
    .innerJoin(schema.brands, eq(schema.brands.id, schema.advertorialDrafts.brandId))
    .innerJoin(
      schema.productNodes,
      eq(schema.productNodes.id, schema.advertorialDrafts.productNodeId),
    )
    .where(
      and(
        eq(schema.advertorialDrafts.orgId, ctx.orgId),
        inArray(schema.advertorialDrafts.id, [...byDraft.keys()]),
      ),
    );

  return drafts
    .map((d) => {
      const m = byDraft.get(d.id)!;
      return {
        ...d,
        ...m,
        score: m.views > 0 ? Math.round((m.ctaClicks / m.views) * 100) : 0,
      };
    })
    .sort((a, b) => b.views - a.views);
}

/** Brand/product rollup (spec: "brand/product/category performance dashboard"). */
export async function getBrandRollup(ctx: AuthCtx, days = 30) {
  requirePermission(ctx, "analytics:read");
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const rows = await db
    .select({
      brandId: schema.analyticsEvents.brandId,
      eventName: schema.analyticsEvents.eventName,
      sessions: countDistinct(schema.analyticsEvents.sessionId),
    })
    .from(schema.analyticsEvents)
    .where(
      and(
        eq(schema.analyticsEvents.orgId, ctx.orgId),
        gte(schema.analyticsEvents.createdAt, since),
        inArray(schema.analyticsEvents.eventName, [...FUNNEL_STEPS]),
        sql`${schema.analyticsEvents.brandId} IS NOT NULL`,
      ),
    )
    .groupBy(schema.analyticsEvents.brandId, schema.analyticsEvents.eventName);

  const byBrand = new Map<string, { views: number; ctaClicks: number }>();
  for (const r of rows) {
    if (!r.brandId) continue;
    const entry = byBrand.get(r.brandId) ?? { views: 0, ctaClicks: 0 };
    const n = Number(r.sessions);
    if (r.eventName === "advertorial_view") entry.views = n;
    if (r.eventName === "cta_click") entry.ctaClicks = n;
    byBrand.set(r.brandId, entry);
  }
  if (byBrand.size === 0) return [];

  const brandRows = await db
    .select({ id: schema.brands.id, name: schema.brands.name })
    .from(schema.brands)
    .where(
      and(
        eq(schema.brands.orgId, ctx.orgId),
        inArray(schema.brands.id, [...byBrand.keys()]),
      ),
    );

  return brandRows.map((b) => {
    const m = byBrand.get(b.id)!;
    return {
      ...b,
      ...m,
      score: m.views > 0 ? Math.round((m.ctaClicks / m.views) * 100) : 0,
    };
  });
}
