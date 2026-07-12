import { and, desc, eq, inArray, like, or, sql } from "drizzle-orm";
import { db, schema } from "@/server/db/client";
import type { AuthCtx } from "@/server/auth/permissions";
import { requirePermission } from "@/server/auth/permissions";
import { assertPlatformAdmin } from "@/server/auth/platformAdmin";
import { audit, auditExternal } from "@/server/services/audit";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/lib/errors";
import { logger } from "@/server/lib/logger";
import {
  TRIAL_DURATION_DAYS,
  TRIAL_EXPIRING_THRESHOLD_DAYS,
  type AccessState,
  type OrgAccessInfo,
  type OrgAccessStatus,
  type TrialNotificationType,
} from "@/shared/access";

const DAY_MS = 86_400_000;

/* ────────────────────────────────────────────────────────────────────────
   Access resolution — the single server-side source of truth.
   All calculations use server-side UTC timestamps; client countdowns are
   presentation only and never decide access.
   ──────────────────────────────────────────────────────────────────────── */

export interface OrgAccess {
  orgId: string;
  status: OrgAccessStatus;
  state: AccessState;
  trialStartedAt: Date | null;
  trialEndsAt: Date | null;
  /** Whole days remaining (ceil), ≥ 0; null when not on trial. */
  daysRemaining: number | null;
  fullAccessActivatedAt: Date | null;
  suspendedAt: Date | null;
}

type OrgRow = typeof schema.organizations.$inferSelect;

export function deriveAccess(org: OrgRow, now: Date = new Date()): OrgAccess {
  const base = {
    orgId: org.id,
    status: org.accessStatus,
    trialStartedAt: org.trialStartedAt,
    trialEndsAt: org.trialEndsAt,
    fullAccessActivatedAt: org.fullAccessActivatedAt,
    suspendedAt: org.suspendedAt,
  };
  if (org.accessStatus === "suspended") {
    return { ...base, state: "SUSPENDED", daysRemaining: null };
  }
  if (org.accessStatus === "full_access") {
    return { ...base, state: "FULL_ACCESS", daysRemaining: null };
  }
  // Trial: fail closed when the end date is missing (should never happen —
  // registration and the backfill both set it).
  if (!org.trialEndsAt) {
    logger.error("org on trial without trial_ends_at — failing closed", {
      orgId: org.id,
    });
    return { ...base, state: "TRIAL_EXPIRED", daysRemaining: 0 };
  }
  const remainingMs = org.trialEndsAt.getTime() - now.getTime();
  if (remainingMs <= 0) {
    return { ...base, state: "TRIAL_EXPIRED", daysRemaining: 0 };
  }
  const daysRemaining = Math.ceil(remainingMs / DAY_MS);
  return {
    ...base,
    state:
      daysRemaining <= TRIAL_EXPIRING_THRESHOLD_DAYS
        ? "TRIAL_EXPIRING"
        : "TRIAL_ACTIVE",
    daysRemaining,
  };
}

export async function getOrgAccess(orgId: string): Promise<OrgAccess> {
  const rows = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.id, orgId))
    .limit(1);
  if (!rows[0]) throw new NotFoundError("Organization not found.");
  return deriveAccess(rows[0]);
}

/* Convenience predicates (spec §7). */
export const isTrialActive = (a: OrgAccess) =>
  a.state === "TRIAL_ACTIVE" || a.state === "TRIAL_EXPIRING";
export const isTrialExpiring = (a: OrgAccess) => a.state === "TRIAL_EXPIRING";
export const isTrialExpired = (a: OrgAccess) => a.state === "TRIAL_EXPIRED";
export const hasFullAccess = (a: OrgAccess) => a.state === "FULL_ACCESS";
export const canPerformRestrictedAction = (a: OrgAccess) =>
  isTrialActive(a) || hasFullAccess(a);

export async function getTrialDaysRemaining(
  orgId: string,
): Promise<number | null> {
  return (await getOrgAccess(orgId)).daysRemaining;
}

/** Serializable snapshot for client components (banner, settings card). */
export function serializeAccess(a: OrgAccess): OrgAccessInfo {
  return {
    status: a.status,
    state: a.state,
    trialStartedAt: a.trialStartedAt?.toISOString() ?? null,
    trialEndsAt: a.trialEndsAt?.toISOString() ?? null,
    daysRemaining: a.daysRemaining,
    fullAccessActivatedAt: a.fullAccessActivatedAt?.toISOString() ?? null,
    suspendedAt: a.suspendedAt?.toISOString() ?? null,
  };
}

const endDateLabel = (d: Date | null) =>
  d
    ? d.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      })
    : "—";

/**
 * The authoritative write gate. Call at every high-value execution point
 * (generation, publishing, experiments, approvals, workspace writes, …).
 * Reads remain available; this only blocks restricted actions.
 */
export async function requireActiveOrgAccess(orgId: string): Promise<OrgAccess> {
  const access = await getOrgAccess(orgId);
  if (canPerformRestrictedAction(access)) return access;
  if (access.state === "SUSPENDED") {
    throw new ForbiddenError(
      "This workspace is suspended. Contact support to restore access.",
    );
  }
  throw new ForbiddenError(
    `Your ${TRIAL_DURATION_DAYS}-day free trial ended on ${endDateLabel(access.trialEndsAt)}. ` +
      "Your data is preserved and read-only. Use “Request Full Access” in Settings to continue.",
  );
}

/* ────────────────────────────────────────────────────────────────────────
   Trial lifecycle — start, notifications, milestone processing.
   ──────────────────────────────────────────────────────────────────────── */

/** Idempotent milestone record: UNIQUE(org, type, channel) absorbs repeats. */
export async function recordTrialNotification(
  orgId: string,
  type: TrialNotificationType,
  channel = "in_app",
): Promise<boolean> {
  const inserted = await db
    .insert(schema.trialNotifications)
    .values({ orgId, type, channel, status: "sent", sentAt: new Date() })
    .onConflictDoNothing()
    .returning({ id: schema.trialNotifications.id });
  return inserted.length > 0;
}

/** Start the 14-day trial at organization creation (spec §4, event #1). */
export function trialWindow(now: Date = new Date()) {
  return {
    trialStartedAt: now,
    trialEndsAt: new Date(now.getTime() + TRIAL_DURATION_DAYS * DAY_MS),
  };
}

/** Milestone type due for a trial org right now (most urgent wins). */
function dueMilestone(a: OrgAccess): TrialNotificationType | null {
  if (a.state === "TRIAL_EXPIRED") return "trial_expired";
  if (a.daysRemaining == null) return null;
  if (a.daysRemaining <= 1) return "trial_1_day";
  if (a.daysRemaining <= 3) return "trial_3_days";
  if (a.daysRemaining <= 7) return "trial_7_days";
  return null;
}

/**
 * Daily scheduler task: record due milestone notifications for every trial
 * org. Runs server-side regardless of user activity, so expiration milestones
 * land even when nobody opens the app. Safe to run any number of times.
 */
export async function processTrialMilestones(): Promise<{
  checked: number;
  recorded: number;
}> {
  const orgs = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.accessStatus, "trial"));

  let recorded = 0;
  for (const org of orgs) {
    const access = deriveAccess(org);
    const milestone = dueMilestone(access);
    if (!milestone) continue;
    try {
      const isNew = await recordTrialNotification(org.id, milestone);
      if (isNew) {
        recorded++;
        await auditExternal(org.id, "system", "trial-scheduler", `trial.notification_${milestone}`, {
          entityType: "organization",
          entityId: org.id,
          metadata: { daysRemaining: access.daysRemaining, trialEndsAt: access.trialEndsAt?.toISOString() },
        });
        if (milestone === "trial_expired") {
          await auditExternal(org.id, "system", "trial-scheduler", "trial.expired", {
            entityType: "organization",
            entityId: org.id,
            metadata: { trialEndsAt: access.trialEndsAt?.toISOString() },
          });
        }
      }
    } catch (err) {
      // Never let one org's failure break the sweep; record for retry next run.
      logger.error("trial milestone processing failed", {
        orgId: org.id,
        milestone,
        err: String(err),
      });
      await db
        .insert(schema.trialNotifications)
        .values({
          orgId: org.id,
          type: milestone,
          channel: "in_app",
          status: "failed",
          error: String(err).slice(0, 500),
        })
        .onConflictDoNothing()
        .catch(() => {});
    }
  }
  return { checked: orgs.length, recorded };
}

/** Latest milestone notifications for an org (settings/trial card). */
export async function listTrialNotifications(ctx: AuthCtx) {
  return db
    .select()
    .from(schema.trialNotifications)
    .where(eq(schema.trialNotifications.orgId, ctx.orgId))
    .orderBy(desc(schema.trialNotifications.createdAt))
    .limit(20);
}

/* ────────────────────────────────────────────────────────────────────────
   Request Full Access — lightweight sales handoff (no payments in-app).
   ──────────────────────────────────────────────────────────────────────── */

const OPEN_REQUEST_STATUSES = ["requested", "contacted", "payment_pending"] as const;

export async function requestFullAccess(ctx: AuthCtx, note?: string) {
  requirePermission(ctx, "org:manage");
  const existing = await db
    .select()
    .from(schema.fullAccessRequests)
    .where(
      and(
        eq(schema.fullAccessRequests.orgId, ctx.orgId),
        inArray(schema.fullAccessRequests.status, [...OPEN_REQUEST_STATUSES]),
      ),
    )
    .limit(1);
  if (existing[0]) {
    // One open request per org — refresh the note instead of duplicating.
    await db
      .update(schema.fullAccessRequests)
      .set({ note: note?.slice(0, 2000) ?? existing[0].note })
      .where(eq(schema.fullAccessRequests.id, existing[0].id));
    return { id: existing[0].id, alreadyOpen: true };
  }
  const [row] = await db
    .insert(schema.fullAccessRequests)
    .values({
      orgId: ctx.orgId,
      requestedByUserId: ctx.userId,
      contactEmail: ctx.email,
      note: note?.slice(0, 2000),
    })
    .returning();
  await audit(ctx, "access.full_access_requested", {
    entityType: "organization",
    entityId: ctx.orgId,
    metadata: { requestId: row.id },
  });
  return { id: row.id, alreadyOpen: false };
}

export async function getOpenFullAccessRequest(ctx: AuthCtx) {
  const rows = await db
    .select()
    .from(schema.fullAccessRequests)
    .where(
      and(
        eq(schema.fullAccessRequests.orgId, ctx.orgId),
        inArray(schema.fullAccessRequests.status, [...OPEN_REQUEST_STATUSES]),
      ),
    )
    .orderBy(desc(schema.fullAccessRequests.createdAt))
    .limit(1);
  return rows[0] ?? null;
}

/* ────────────────────────────────────────────────────────────────────────
   Platform administration — gated by PLATFORM_ADMIN_EMAILS (server env).
   Org-level roles (including org super_admin) have NO authority here, so a
   customer can never extend or activate their own workspace.
   ──────────────────────────────────────────────────────────────────────── */

export async function listOrgAccess(ctx: AuthCtx) {
  assertPlatformAdmin(ctx);
  const orgs = await db
    .select()
    .from(schema.organizations)
    .orderBy(desc(schema.organizations.createdAt));
  const counts = await db
    .select({
      orgId: schema.memberships.orgId,
      members: sql<number>`count(*)::int`,
    })
    .from(schema.memberships)
    .groupBy(schema.memberships.orgId);
  const memberCount = new Map(counts.map((c) => [c.orgId, c.members]));
  return orgs.map((org) => ({
    org,
    access: deriveAccess(org),
    members: memberCount.get(org.id) ?? 0,
  }));
}

async function loadOrg(orgId: string) {
  const rows = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.id, orgId))
    .limit(1);
  if (!rows[0]) throw new NotFoundError("Organization not found.");
  return rows[0];
}

/** Clear future-milestone rows so a new trial window can re-notify. */
async function resetMilestoneNotifications(orgId: string) {
  await db
    .delete(schema.trialNotifications)
    .where(
      and(
        eq(schema.trialNotifications.orgId, orgId),
        inArray(schema.trialNotifications.type, [
          "trial_7_days",
          "trial_3_days",
          "trial_1_day",
          "trial_expired",
        ]),
      ),
    );
}

export async function extendTrial(
  ctx: AuthCtx,
  orgId: string,
  days: number,
  reason: string,
) {
  assertPlatformAdmin(ctx);
  if (!Number.isInteger(days) || days < 1 || days > 90) {
    throw new ValidationError("Extension must be between 1 and 90 days.");
  }
  if (!reason.trim()) throw new ValidationError("A reason is required.");
  const org = await loadOrg(orgId);
  if (org.accessStatus === "suspended") {
    throw new ValidationError("Restore the organization before extending its trial.");
  }
  const now = new Date();
  const base = org.trialEndsAt && org.trialEndsAt > now ? org.trialEndsAt : now;
  const newEnds = new Date(base.getTime() + days * DAY_MS);
  await db
    .update(schema.organizations)
    .set({
      accessStatus: "trial",
      trialEndsAt: newEnds,
      trialStartedAt: org.trialStartedAt ?? now,
      trialExtendedAt: now,
      trialExtendedByUserId: ctx.userId,
      trialExtensionReason: reason.slice(0, 1000),
    })
    .where(eq(schema.organizations.id, orgId));
  await resetMilestoneNotifications(orgId);
  await auditExternal(orgId, "user", ctx.email, "trial.extended", {
    actorUserId: ctx.userId,
    entityType: "organization",
    entityId: orgId,
    metadata: {
      days,
      reason: reason.slice(0, 500),
      from: org.trialEndsAt?.toISOString() ?? null,
      to: newEnds.toISOString(),
    },
  });
  return { trialEndsAt: newEnds };
}

export async function setTrialEndDate(
  ctx: AuthCtx,
  orgId: string,
  endsAt: Date,
  reason: string,
) {
  assertPlatformAdmin(ctx);
  if (Number.isNaN(endsAt.getTime())) throw new ValidationError("Invalid date.");
  const now = Date.now();
  if (endsAt.getTime() > now + 2 * 365 * DAY_MS) {
    throw new ValidationError("End date can be at most 2 years ahead.");
  }
  if (!reason.trim()) throw new ValidationError("A reason is required.");
  const org = await loadOrg(orgId);
  if (org.accessStatus === "suspended") {
    throw new ValidationError("Restore the organization before changing its trial.");
  }
  await db
    .update(schema.organizations)
    .set({
      accessStatus: "trial",
      trialEndsAt: endsAt,
      trialStartedAt: org.trialStartedAt ?? new Date(),
      trialExtendedAt: new Date(),
      trialExtendedByUserId: ctx.userId,
      trialExtensionReason: reason.slice(0, 1000),
    })
    .where(eq(schema.organizations.id, orgId));
  await resetMilestoneNotifications(orgId);
  await auditExternal(orgId, "user", ctx.email, "trial.end_date_set", {
    actorUserId: ctx.userId,
    entityType: "organization",
    entityId: orgId,
    metadata: {
      reason: reason.slice(0, 500),
      from: org.trialEndsAt?.toISOString() ?? null,
      to: endsAt.toISOString(),
    },
  });
  return { trialEndsAt: endsAt };
}

/**
 * Manual full-access activation after EXTERNAL payment. Idempotent: activating
 * an already-active org is a no-op success (no duplicate audit/notification).
 */
export async function activateFullAccess(
  ctx: AuthCtx,
  orgId: string,
  opts: { paymentReference?: string; note?: string } = {},
) {
  assertPlatformAdmin(ctx);
  const org = await loadOrg(orgId);
  if (org.accessStatus === "full_access") {
    return { alreadyActive: true, activatedAt: org.fullAccessActivatedAt };
  }
  const now = new Date();
  await db
    .update(schema.organizations)
    .set({
      accessStatus: "full_access",
      fullAccessActivatedAt: now,
      fullAccessActivatedByUserId: ctx.userId,
      paymentReference: opts.paymentReference?.slice(0, 500) ?? org.paymentReference,
      accessNote: opts.note?.slice(0, 2000) ?? org.accessNote,
      suspendedAt: null,
      suspendedByUserId: null,
      suspensionReason: null,
    })
    .where(eq(schema.organizations.id, orgId));
  // Close any open request for this org.
  await db
    .update(schema.fullAccessRequests)
    .set({ status: "completed" })
    .where(
      and(
        eq(schema.fullAccessRequests.orgId, orgId),
        inArray(schema.fullAccessRequests.status, [...OPEN_REQUEST_STATUSES]),
      ),
    );
  await recordTrialNotification(orgId, "full_access_activated");
  await auditExternal(orgId, "user", ctx.email, "access.full_access_activated", {
    actorUserId: ctx.userId,
    entityType: "organization",
    entityId: orgId,
    metadata: {
      paymentReference: opts.paymentReference?.slice(0, 200),
      note: opts.note?.slice(0, 500),
      previousStatus: org.accessStatus,
    },
  });
  return { alreadyActive: false, activatedAt: now };
}

export async function suspendOrg(ctx: AuthCtx, orgId: string, reason: string) {
  assertPlatformAdmin(ctx);
  if (!reason.trim()) throw new ValidationError("A reason is required.");
  const org = await loadOrg(orgId);
  if (org.accessStatus === "suspended") return { alreadySuspended: true };
  await db
    .update(schema.organizations)
    .set({
      accessStatus: "suspended",
      suspendedAt: new Date(),
      suspendedByUserId: ctx.userId,
      suspensionReason: reason.slice(0, 1000),
    })
    .where(eq(schema.organizations.id, orgId));
  await auditExternal(orgId, "user", ctx.email, "access.suspended", {
    actorUserId: ctx.userId,
    entityType: "organization",
    entityId: orgId,
    metadata: { reason: reason.slice(0, 500), previousStatus: org.accessStatus },
  });
  return { alreadySuspended: false };
}

export async function restoreOrg(ctx: AuthCtx, orgId: string) {
  assertPlatformAdmin(ctx);
  const org = await loadOrg(orgId);
  if (org.accessStatus !== "suspended") return { alreadyActive: true };
  // Return to full access when previously activated; otherwise back to the
  // trial (whose window is unchanged — it may legitimately be expired).
  const restoredStatus: OrgAccessStatus = org.fullAccessActivatedAt
    ? "full_access"
    : "trial";
  await db
    .update(schema.organizations)
    .set({
      accessStatus: restoredStatus,
      suspendedAt: null,
      suspendedByUserId: null,
      suspensionReason: null,
    })
    .where(eq(schema.organizations.id, orgId));
  await auditExternal(orgId, "user", ctx.email, "access.restored", {
    actorUserId: ctx.userId,
    entityType: "organization",
    entityId: orgId,
    metadata: { restoredStatus },
  });
  return { alreadyActive: false, restoredStatus };
}

export async function listFullAccessRequests(ctx: AuthCtx) {
  assertPlatformAdmin(ctx);
  return db
    .select({
      request: schema.fullAccessRequests,
      orgName: schema.organizations.name,
    })
    .from(schema.fullAccessRequests)
    .innerJoin(
      schema.organizations,
      eq(schema.fullAccessRequests.orgId, schema.organizations.id),
    )
    .orderBy(desc(schema.fullAccessRequests.createdAt))
    .limit(50);
}

/** Cross-org trial/access audit trail for the platform admin. */
export async function listTrialAuditLogs(ctx: AuthCtx) {
  assertPlatformAdmin(ctx);
  return db
    .select({
      log: schema.auditLogs,
      orgName: schema.organizations.name,
    })
    .from(schema.auditLogs)
    .innerJoin(
      schema.organizations,
      eq(schema.auditLogs.orgId, schema.organizations.id),
    )
    .where(
      or(
        like(schema.auditLogs.action, "trial.%"),
        like(schema.auditLogs.action, "access.%"),
      ),
    )
    .orderBy(desc(schema.auditLogs.createdAt))
    .limit(100);
}
