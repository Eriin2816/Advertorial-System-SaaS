"use server";

import { revalidatePath } from "next/cache";
import { getCtxOrThrow } from "@/server/auth/session";
import { sendHandoffToFigma } from "@/server/services/design";
import { toUserMessage } from "@/server/lib/errors";
import { checkRateLimit, RATE_LIMITS } from "@/server/lib/rateLimit";

export type FormState = { error?: string; success?: string } | undefined;

export async function sendToFigmaAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const draftId = String(formData.get("draftId") ?? "");
    const fileKey = String(formData.get("fileKey") ?? "");
    const result = await sendHandoffToFigma(ctx, draftId, fileKey);
    revalidatePath("/design-queue");
    revalidatePath(`/drafts/${draftId}`);
    return {
      success: `Handoff posted to Figma file ${result.fileKey} — draft marked sent to design.`,
    };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}
