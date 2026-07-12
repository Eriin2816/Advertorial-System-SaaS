import { ForbiddenError } from "@/server/lib/errors";
import type { AuthCtx } from "./permissions";

/**
 * Platform-level super admin — the operator identity that manages client
 * trials and access across ALL organizations.
 *
 * Why not the org `super_admin` role? In this product every self-registered
 * org creator is `super_admin` of their own workspace — reusing that role
 * would let trial customers extend or activate their own trials. Platform
 * authority therefore comes from the server-only PLATFORM_ADMIN_EMAILS env
 * var (comma-separated email allowlist). It cannot be granted, escalated, or
 * spoofed from the application: there is no code path that writes it.
 */
export function isPlatformAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  const allow = (process.env.PLATFORM_ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allow.includes(email.trim().toLowerCase());
}

export function assertPlatformAdmin(ctx: AuthCtx): void {
  if (!isPlatformAdmin(ctx.email)) {
    throw new ForbiddenError("Platform administrator access required.");
  }
}
