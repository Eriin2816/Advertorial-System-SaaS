"use server";

import { revalidatePath } from "next/cache";
import { getCtxOrThrow } from "@/server/auth/session";
import { archiveClaim, createClaim } from "@/server/services/claims";
import { claimInputSchema } from "@/shared/schemas/inputs";
import { toUserMessage } from "@/server/lib/errors";
import { checkRateLimit, RATE_LIMITS } from "@/server/lib/rateLimit";

export type FormState = { error?: string; success?: string } | undefined;

export async function createClaimAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const parsed = claimInputSchema.safeParse({
      brandId: formData.get("brandId"),
      productNodeId: formData.get("productNodeId") ?? "",
      type: formData.get("type"),
      text: formData.get("text"),
      category: formData.get("category"),
      substantiation: formData.get("substantiation") ?? "",
      notes: formData.get("notes") ?? "",
    });
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    await createClaim(ctx, parsed.data);
    revalidatePath("/claims");
    revalidatePath("/compliance");
    return { success: "Claim added to the library." };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function archiveClaimAction(formData: FormData): Promise<void> {
  const ctx = await getCtxOrThrow();
  const claimId = String(formData.get("claimId") ?? "");
  await archiveClaim(ctx, claimId);
  revalidatePath("/claims");
  revalidatePath("/compliance");
}
