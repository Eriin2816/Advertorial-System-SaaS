"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getCtxOrThrow } from "@/server/auth/session";
import { db, schema } from "@/server/db/client";
import {
  changeMemberRole,
  createInvitation,
  updateApproverRoles,
} from "@/server/services/orgs";
import { requestFullAccess } from "@/server/services/access";
import { toUserMessage } from "@/server/lib/errors";
import { checkRateLimit, RATE_LIMITS } from "@/server/lib/rateLimit";
import { MEMBER_ROLES, type MemberRole } from "@/shared/types";

export type FormState =
  | { error?: string; success?: string; inviteUrl?: string }
  | undefined;

export async function requestFullAccessAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const note = String(formData.get("note") ?? "").trim() || undefined;
    const result = await requestFullAccess(ctx, note);
    revalidatePath("/settings");
    return {
      success: result.alreadyOpen
        ? "Your request is already with our team — we've updated the note."
        : "Request sent. We'll contact you with payment instructions; access is activated right after confirmation.",
    };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function updateProfileAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const name = z.string().min(1).max(120).safeParse(formData.get("name"));
    if (!name.success) return { error: "Enter a valid name." };
    await db
      .update(schema.users)
      .set({ name: name.data.trim() })
      .where(eq(schema.users.id, ctx.userId));
    revalidatePath("/settings");
    return { success: "Profile updated." };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function inviteMemberAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const parsed = z
      .object({
        email: z.string().email("Enter a valid email.").max(320),
        role: z.enum(MEMBER_ROLES),
      })
      .safeParse({ email: formData.get("email"), role: formData.get("role") });
    if (!parsed.success) return { error: parsed.error.issues[0].message };

    const { inviteUrl } = await createInvitation(ctx, parsed.data);
    revalidatePath("/settings");
    return {
      success: `Invitation created for ${parsed.data.email} — share this link (valid 7 days):`,
      inviteUrl,
    };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function updateApproverRolesAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const roles = formData
      .getAll("roles")
      .map((r) => String(r))
      .filter((r): r is MemberRole =>
        (MEMBER_ROLES as readonly string[]).includes(r),
      );
    await updateApproverRoles(ctx, roles);
    revalidatePath("/settings");
    revalidatePath("/approvals");
    return { success: "Approver roles saved. Super admin can always approve." };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function changeRoleAction(formData: FormData): Promise<void> {
  const ctx = await getCtxOrThrow();
  const membershipId = String(formData.get("membershipId") ?? "");
  const role = String(formData.get("role") ?? "") as MemberRole;
  if (!MEMBER_ROLES.includes(role)) return;
  await changeMemberRole(ctx, membershipId, role);
  revalidatePath("/settings");
}
