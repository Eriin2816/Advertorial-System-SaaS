import { db, schema } from "@/server/db/client";
import type { AuthCtx } from "@/server/auth/permissions";
import { logger } from "@/server/lib/logger";

/**
 * Append-only audit trail for sensitive actions (SECURITY_CHECKLIST §7).
 * Failures are logged but never break the primary action.
 */

interface AuditDetails {
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}

export async function audit(
  ctx: AuthCtx,
  action: string,
  details: AuditDetails = {},
): Promise<void> {
  try {
    await db.insert(schema.auditLogs).values({
      orgId: ctx.orgId,
      actorType: "user",
      actorUserId: ctx.userId,
      actorLabel: ctx.email,
      action,
      entityType: details.entityType,
      entityId: details.entityId,
      metadata: details.metadata ?? {},
      ipAddress: details.ipAddress,
    });
  } catch (err) {
    logger.error("audit write failed", { action, err: String(err) });
  }
}

/** For actions performed by Slack users, the system, or a user outside a full ctx. */
export async function auditExternal(
  orgId: string,
  actorType: "slack" | "system" | "user",
  actorLabel: string,
  action: string,
  details: AuditDetails & { actorUserId?: string } = {},
): Promise<void> {
  try {
    await db.insert(schema.auditLogs).values({
      orgId,
      actorType,
      actorUserId: details.actorUserId ?? null,
      actorLabel,
      action,
      entityType: details.entityType,
      entityId: details.entityId,
      metadata: details.metadata ?? {},
    });
  } catch (err) {
    logger.error("audit write failed", { action, err: String(err) });
  }
}
