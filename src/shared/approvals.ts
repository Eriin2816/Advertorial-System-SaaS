import { MEMBER_ROLES, type MemberRole } from "./types";

/**
 * Who may approve / reject / request-revision on a draft.
 *
 * `super_admin` is always an approver (god-role) and is never stored in the
 * configurable list. Every other role is opt-in via the workspace setting
 * `organizations.settings.approverRoles`. When that setting is absent, the
 * defaults below preserve the platform's original behavior.
 */
export const DEFAULT_APPROVER_ROLES: readonly MemberRole[] = [
  "admin",
  "copy_reviewer",
];

/** Roles a workspace admin can toggle as approvers (super_admin excluded — always on). */
export const CONFIGURABLE_APPROVER_ROLES: readonly MemberRole[] =
  MEMBER_ROLES.filter((r) => r !== "super_admin");

type Settings = Record<string, unknown> | null | undefined;

/** The configured approver roles for a workspace (super_admin implied separately). */
export function getApproverRoles(settings: Settings): MemberRole[] {
  const raw = settings?.["approverRoles"];
  if (Array.isArray(raw)) {
    return raw.filter(
      (r): r is MemberRole =>
        typeof r === "string" && (MEMBER_ROLES as readonly string[]).includes(r),
    );
  }
  return [...DEFAULT_APPROVER_ROLES];
}

/** Whether a role may act on the approval queue for a given workspace. */
export function canApproveDrafts(role: MemberRole, settings: Settings): boolean {
  if (role === "super_admin") return true; // god-role — always
  return getApproverRoles(settings).includes(role);
}
