import { and, eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db, schema } from "@/server/db/client";
import {
  requirePermission,
  type AuthCtx,
} from "@/server/auth/permissions";
import { audit } from "@/server/services/audit";
import {
  requireActiveOrgAccess,
  recordTrialNotification,
  trialWindow,
} from "@/server/services/access";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/server/lib/errors";
import { randomToken, sha256Hex } from "@/server/lib/crypto";
import { MEMBER_ROLES, type MemberRole } from "@/shared/types";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Registration: creates user + their own organization as super_admin. */
export async function registerUserWithOrg(input: {
  email: string;
  name: string;
  password: string;
  orgName: string;
}) {
  const email = input.email.toLowerCase().trim();

  const existing = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);
  if (existing.length > 0) {
    throw new ConflictError("An account with that email already exists.");
  }

  const baseSlug = slugify(input.orgName) || "workspace";
  let slug = baseSlug;
  for (let i = 2; ; i++) {
    const taken = await db
      .select({ id: schema.organizations.id })
      .from(schema.organizations)
      .where(eq(schema.organizations.slug, slug))
      .limit(1);
    if (taken.length === 0) break;
    slug = `${baseSlug}-${i}`;
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const [user] = await db
    .insert(schema.users)
    .values({ email, name: input.name.trim(), passwordHash })
    .returning();
  // Trial starts at organization creation (spec: preferred start event #1).
  const trial = trialWindow();
  const [org] = await db
    .insert(schema.organizations)
    .values({ name: input.orgName.trim(), slug, ...trial })
    .returning();
  await db.insert(schema.memberships).values({
    orgId: org.id,
    userId: user.id,
    role: "super_admin",
  });

  const ctx = { userId: user.id, orgId: org.id, role: "super_admin" as const, email, name: user.name };
  await audit(ctx, "org.created", {
    entityType: "organization",
    entityId: org.id,
    metadata: { slug },
  });
  await audit(ctx, "trial.started", {
    entityType: "organization",
    entityId: org.id,
    metadata: {
      trialStartedAt: trial.trialStartedAt.toISOString(),
      trialEndsAt: trial.trialEndsAt.toISOString(),
    },
  });
  await recordTrialNotification(org.id, "trial_started");

  return { user, org };
}

export async function getOrg(ctx: AuthCtx) {
  const rows = await db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.id, ctx.orgId))
    .limit(1);
  if (!rows[0]) throw new NotFoundError("Organization not found.");
  return rows[0];
}

/**
 * Configure which member roles may act on the approval queue.
 * super_admin is always an approver and is never stored here.
 */
export async function updateApproverRoles(ctx: AuthCtx, roles: MemberRole[]) {
  requirePermission(ctx, "org:manage");
  const valid = [...new Set(roles)].filter(
    (r): r is MemberRole =>
      (MEMBER_ROLES as readonly string[]).includes(r) && r !== "super_admin",
  );
  const org = await getOrg(ctx);
  await db
    .update(schema.organizations)
    .set({ settings: { ...(org.settings ?? {}), approverRoles: valid } })
    .where(eq(schema.organizations.id, ctx.orgId));
  await audit(ctx, "org.approver_roles_changed", {
    entityType: "organization",
    entityId: ctx.orgId,
    metadata: { approverRoles: valid },
  });
  return valid;
}

export async function listMembers(ctx: AuthCtx) {
  return db
    .select({
      membershipId: schema.memberships.id,
      userId: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
      role: schema.memberships.role,
      joinedAt: schema.memberships.createdAt,
      lastLoginAt: schema.users.lastLoginAt,
    })
    .from(schema.memberships)
    .innerJoin(schema.users, eq(schema.users.id, schema.memberships.userId))
    .where(eq(schema.memberships.orgId, ctx.orgId));
}

export async function changeMemberRole(
  ctx: AuthCtx,
  membershipId: string,
  role: MemberRole,
) {
  requirePermission(ctx, "members:manage_roles");
  const rows = await db
    .select()
    .from(schema.memberships)
    .where(
      and(
        eq(schema.memberships.id, membershipId),
        eq(schema.memberships.orgId, ctx.orgId),
      ),
    )
    .limit(1);
  const membership = rows[0];
  if (!membership) throw new NotFoundError("Member not found.");
  if (membership.userId === ctx.userId) {
    throw new ValidationError("You can't change your own role.");
  }

  await db
    .update(schema.memberships)
    .set({ role })
    .where(eq(schema.memberships.id, membershipId));
  // Invalidate the member's active sessions so the new role takes effect.
  await db
    .update(schema.users)
    .set({
      tokenVersion: (
        await db
          .select({ v: schema.users.tokenVersion })
          .from(schema.users)
          .where(eq(schema.users.id, membership.userId))
      )[0].v + 1,
    })
    .where(eq(schema.users.id, membership.userId));

  await audit(ctx, "member.role_changed", {
    entityType: "membership",
    entityId: membershipId,
    metadata: { from: membership.role, to: role },
  });
}

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export async function createInvitation(
  ctx: AuthCtx,
  input: { email: string; role: MemberRole },
) {
  requirePermission(ctx, "members:invite");
  await requireActiveOrgAccess(ctx.orgId);
  const email = input.email.toLowerCase().trim();

  const token = randomToken();
  const [invite] = await db
    .insert(schema.invitations)
    .values({
      orgId: ctx.orgId,
      email,
      role: input.role,
      tokenHash: sha256Hex(token),
      invitedBy: ctx.userId,
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
    })
    .returning();

  await audit(ctx, "member.invited", {
    entityType: "invitation",
    entityId: invite.id,
    metadata: { email, role: input.role },
  });

  const base = process.env.APP_URL ?? "http://localhost:3000";
  return { invite, inviteUrl: `${base}/invite/${token}` };
}

export async function getInvitationByToken(token: string) {
  const rows = await db
    .select({
      invitation: schema.invitations,
      orgName: schema.organizations.name,
    })
    .from(schema.invitations)
    .innerJoin(
      schema.organizations,
      eq(schema.organizations.id, schema.invitations.orgId),
    )
    .where(eq(schema.invitations.tokenHash, sha256Hex(token)))
    .limit(1);
  const row = rows[0];
  if (!row) throw new NotFoundError("Invitation not found.");
  if (row.invitation.status !== "pending") {
    throw new ValidationError("This invitation is no longer valid.");
  }
  if (row.invitation.expiresAt.getTime() < Date.now()) {
    throw new ValidationError("This invitation has expired.");
  }
  return row;
}

/** Accept an invite: create the user (or attach existing) + membership. */
export async function acceptInvitation(
  token: string,
  input: { name: string; password: string },
) {
  const { invitation } = await getInvitationByToken(token);

  let userId: string;
  const existing = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, invitation.email))
    .limit(1);

  if (existing[0]) {
    userId = existing[0].id;
  } else {
    const passwordHash = await bcrypt.hash(input.password, 12);
    const [user] = await db
      .insert(schema.users)
      .values({
        email: invitation.email,
        name: input.name.trim(),
        passwordHash,
      })
      .returning();
    userId = user.id;
  }

  const already = await db
    .select({ id: schema.memberships.id })
    .from(schema.memberships)
    .where(
      and(
        eq(schema.memberships.orgId, invitation.orgId),
        eq(schema.memberships.userId, userId),
      ),
    )
    .limit(1);
  if (already.length === 0) {
    await db.insert(schema.memberships).values({
      orgId: invitation.orgId,
      userId,
      role: invitation.role,
    });
  }

  await db
    .update(schema.invitations)
    .set({ status: "accepted", acceptedAt: new Date() })
    .where(eq(schema.invitations.id, invitation.id));

  return { email: invitation.email };
}
