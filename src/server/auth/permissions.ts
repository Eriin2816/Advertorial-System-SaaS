import type { MemberRole } from "@/shared/types";
import { ForbiddenError } from "@/server/lib/errors";

/**
 * RBAC permission matrix — the single authority for what each role may do.
 * UI hides what a role can't do as a convenience; these checks are the law.
 */

export const PERMISSION_KEYS = [
  "org:manage",
  "members:invite",
  "members:manage_roles",
  "brands:read",
  "brands:write",
  "nodes:write",
  "claims:write",
  "compliance:manage",
  "drafts:read",
  "drafts:generate",
  "drafts:send_for_review",
  "drafts:review", // approve / reject / request revision
  "design:manage",
  "publishing:manage",
  "experiments:manage",
  "integrations:manage",
  "audit:read",
  "analytics:read",
] as const;
export type Permission = (typeof PERMISSION_KEYS)[number];

const ALL: MemberRole[] = [
  "super_admin",
  "admin",
  "strategist",
  "copy_reviewer",
  "designer",
  "developer",
  "viewer",
  "client_reviewer",
];
const ADMINS: MemberRole[] = ["super_admin", "admin"];

const MATRIX: Record<Permission, MemberRole[]> = {
  "org:manage": ADMINS,
  "members:invite": ADMINS,
  "members:manage_roles": ADMINS,
  "brands:read": ALL,
  "brands:write": [...ADMINS, "strategist"],
  "nodes:write": [...ADMINS, "strategist"],
  "claims:write": [...ADMINS, "strategist", "copy_reviewer"],
  "compliance:manage": [...ADMINS, "copy_reviewer"],
  "drafts:read": ALL,
  "drafts:generate": [...ADMINS, "strategist"],
  "drafts:send_for_review": [...ADMINS, "strategist"],
  "drafts:review": [...ADMINS, "copy_reviewer"],
  "design:manage": [...ADMINS, "designer"],
  "publishing:manage": [...ADMINS, "developer"],
  "experiments:manage": [...ADMINS, "strategist"],
  "integrations:manage": ADMINS,
  "audit:read": ADMINS,
  "analytics:read": ALL,
};

export function hasPermission(role: MemberRole, perm: Permission): boolean {
  // super_admin is the org owner and always holds every permission — current
  // and any added later — so it can never be locked out of its own workspace
  // (approvals included). All other roles are governed strictly by the matrix.
  if (role === "super_admin") return true;
  return MATRIX[perm].includes(role);
}

export interface AuthCtx {
  userId: string;
  orgId: string;
  role: MemberRole;
  email: string;
  name: string;
}

export function requirePermission(ctx: AuthCtx, perm: Permission): void {
  if (!hasPermission(ctx.role, perm)) {
    throw new ForbiddenError(
      `Your role (${ctx.role.replace("_", " ")}) can't perform this action.`,
    );
  }
}
