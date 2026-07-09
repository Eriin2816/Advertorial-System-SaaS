"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCtxOrThrow } from "@/server/auth/session";
import { generateDraft } from "@/server/services/generation";
import { GenerationInputsSchema } from "@/shared/schemas/advertorial";
import { toUserMessage } from "@/server/lib/errors";
import { checkRateLimit, RATE_LIMITS } from "@/server/lib/rateLimit";
import { logger } from "@/server/lib/logger";

export type FormState = { error?: string } | undefined;

export async function generateAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  let draftId = "";
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`generation:${ctx.userId}`, RATE_LIMITS.generation);

    const parsed = GenerationInputsSchema.safeParse({
      brandId: formData.get("brandId"),
      productNodeId: formData.get("productNodeId"),
      pageType: formData.get("pageType"),
      flowTemplate: formData.get("flowTemplate"),
      persona: formData.get("persona"),
      angle: formData.get("angle") ?? "",
      offer: formData.get("offer") ?? "",
      tone: formData.get("tone") || undefined,
      desiredLength: formData.get("desiredLength") || undefined,
      funnelStage: formData.get("funnelStage") || undefined,
      trafficSource: formData.get("trafficSource") || undefined,
      performanceObjective: formData.get("performanceObjective") || undefined,
      additionalInstructions: formData.get("additionalInstructions") ?? "",
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0].message };
    }

    const draft = await generateDraft(ctx, parsed.data);
    draftId = draft.id;
  } catch (err) {
    logger.error("generation failed", { err: String(err) });
    return { error: toUserMessage(err) };
  }
  revalidatePath("/drafts");
  redirect(`/drafts/${draftId}`);
}
