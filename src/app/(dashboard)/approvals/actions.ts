"use server";

import { revalidatePath } from "next/cache";
import { getCtxOrThrow } from "@/server/auth/session";
import { decideDraftFromDashboard } from "@/server/services/approvals";
import { toUserMessage } from "@/server/lib/errors";
import { checkRateLimit, RATE_LIMITS } from "@/server/lib/rateLimit";

export type FormState = { error?: string; success?: string } | undefined;

export async function decideDraftAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);

    const draftId = String(formData.get("draftId") ?? "");
    const decision = String(formData.get("decision") ?? "");
    const feedback = String(formData.get("feedback") ?? "").trim();

    if (!["approved", "rejected", "revision_requested"].includes(decision)) {
      return { error: "Invalid decision." };
    }

    await decideDraftFromDashboard(ctx, {
      draftId,
      decision: decision as "approved" | "rejected" | "revision_requested",
      feedback: feedback || undefined,
    });

    revalidatePath("/approvals");
    revalidatePath("/drafts");
    revalidatePath(`/drafts/${draftId}`);
    revalidatePath("/design-queue");
    return { success: `Draft ${decision.replaceAll("_", " ")}.` };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}
