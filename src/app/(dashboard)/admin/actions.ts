"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCtxOrThrow } from "@/server/auth/session";
import {
  activateFullAccess,
  extendTrial,
  restoreOrg,
  setTrialEndDate,
  suspendOrg,
} from "@/server/services/access";
import { toUserMessage } from "@/server/lib/errors";
import { checkRateLimit, RATE_LIMITS } from "@/server/lib/rateLimit";

export type FormState = { error?: string; success?: string } | undefined;

const orgIdSchema = z.string().uuid("Invalid organization.");

export async function extendTrialAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const parsed = z
      .object({
        orgId: orgIdSchema,
        days: z.coerce.number().int().min(1).max(90),
        reason: z.string().min(3, "Give a short reason.").max(1000),
      })
      .safeParse({
        orgId: formData.get("orgId"),
        days: formData.get("days"),
        reason: formData.get("reason"),
      });
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const { trialEndsAt } = await extendTrial(
      ctx,
      parsed.data.orgId,
      parsed.data.days,
      parsed.data.reason,
    );
    revalidatePath("/admin");
    return {
      success: `Trial extended — now ends ${trialEndsAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })} (UTC).`,
    };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function setTrialEndDateAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const parsed = z
      .object({
        orgId: orgIdSchema,
        endsAt: z.string().min(1, "Pick a date."),
        reason: z.string().min(3, "Give a short reason.").max(1000),
      })
      .safeParse({
        orgId: formData.get("orgId"),
        endsAt: formData.get("endsAt"),
        reason: formData.get("reason"),
      });
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    // datetime-local has no zone; treat the input as UTC end-of-day intent.
    const endsAt = new Date(parsed.data.endsAt);
    await setTrialEndDate(ctx, parsed.data.orgId, endsAt, parsed.data.reason);
    revalidatePath("/admin");
    return { success: "Custom trial end date saved." };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function activateFullAccessAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const parsed = z
      .object({
        orgId: orgIdSchema,
        paymentReference: z.string().max(500).optional(),
        note: z.string().max(2000).optional(),
        confirm: z.literal("on", {
          message: "Tick the confirmation checkbox first.",
        }),
      })
      .safeParse({
        orgId: formData.get("orgId"),
        paymentReference:
          String(formData.get("paymentReference") ?? "").trim() || undefined,
        note: String(formData.get("note") ?? "").trim() || undefined,
        confirm: formData.get("confirm"),
      });
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const result = await activateFullAccess(ctx, parsed.data.orgId, {
      paymentReference: parsed.data.paymentReference,
      note: parsed.data.note,
    });
    revalidatePath("/admin");
    return {
      success: result.alreadyActive
        ? "Organization already has full access — nothing changed."
        : "Full access activated. All features are restored immediately.",
    };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function suspendOrgAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const parsed = z
      .object({
        orgId: orgIdSchema,
        reason: z.string().min(3, "Give a short reason.").max(1000),
      })
      .safeParse({ orgId: formData.get("orgId"), reason: formData.get("reason") });
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    await suspendOrg(ctx, parsed.data.orgId, parsed.data.reason);
    revalidatePath("/admin");
    return { success: "Organization suspended." };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function restoreOrgAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const parsed = orgIdSchema.safeParse(formData.get("orgId"));
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const result = await restoreOrg(ctx, parsed.data);
    revalidatePath("/admin");
    return {
      success:
        "alreadyActive" in result && result.alreadyActive
          ? "Organization isn't suspended — nothing changed."
          : `Access restored (${result.restoredStatus === "full_access" ? "full access" : "trial"}).`,
    };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}
