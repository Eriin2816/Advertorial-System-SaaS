"use server";

import { revalidatePath } from "next/cache";
import { getCtxOrThrow } from "@/server/auth/session";
import { transitionDraft } from "@/server/services/drafts";
import { regenerateDraft } from "@/server/services/generation";
import { sendDraftForReview } from "@/server/services/approvals";
import { toUserMessage } from "@/server/lib/errors";
import { checkRateLimit, RATE_LIMITS } from "@/server/lib/rateLimit";
import type { DraftStatus } from "@/shared/types";
import { DRAFT_STATUSES } from "@/shared/types";

export type FormState = { error?: string; success?: string } | undefined;

export async function transitionDraftAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const draftId = String(formData.get("draftId") ?? "");
    const to = String(formData.get("to") ?? "") as DraftStatus;
    if (!DRAFT_STATUSES.includes(to)) return { error: "Invalid status." };
    await transitionDraft(ctx, draftId, to);
    revalidatePath(`/drafts/${draftId}`);
    revalidatePath("/drafts");
    revalidatePath("/design-queue");
    return { success: `Moved to ${to.replaceAll("_", " ")}.` };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function sendForReviewAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const draftId = String(formData.get("draftId") ?? "");
    const result = await sendDraftForReview(ctx, draftId);
    revalidatePath(`/drafts/${draftId}`);
    revalidatePath("/drafts");
    revalidatePath("/approvals");
    return {
      success: result.sentToSlack
        ? "Sent to Slack for review."
        : "Sent for review — Slack isn't configured, so review it in the Approvals section.",
    };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function regenerateAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`generation:${ctx.userId}`, RATE_LIMITS.generation);
    const draftId = String(formData.get("draftId") ?? "");
    const reason = String(formData.get("reason") ?? "").trim();
    if (reason.length < 5) {
      return { error: "Give a revision reason (at least a few words)." };
    }
    await regenerateDraft(ctx, draftId, reason.slice(0, 2000));
    revalidatePath(`/drafts/${draftId}`);
    revalidatePath("/drafts");
    return { success: "New version generated." };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}
