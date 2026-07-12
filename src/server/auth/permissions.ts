import { ForbiddenError } from "@/server/lib/errors";
import type { MemberRole } from "@/shared/types";
import {
  hasPermission,
  PERMISSION_KEYS,
  type Permission,
} from "@/shared/permissions";

/**
 * Server-side RBAC. The matrix + `hasPermission` live in the client-safe
 * `@/shared/permissions` module and are re-exported here for existing imports;
 * `requirePermission` (which throws) stays server-only.
 */
export { hasPermission, PERMISSION_KEYS };
export type { Permission };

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
