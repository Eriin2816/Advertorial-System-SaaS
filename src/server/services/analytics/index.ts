import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/server/db/client";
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
