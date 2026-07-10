"use server";

import { revalidatePath } from "next/cache";
import { getCtxOrThrow } from "@/server/auth/session";
import { syncBrandProducts } from "@/server/services/shopify";
import { toUserMessage } from "@/server/lib/errors";
import { checkRateLimit } from "@/server/lib/rateLimit";

export type FormState = { error?: string; success?: string } | undefined;

export async function syncShopifyAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`shopify-sync:${ctx.userId}`, { limit: 4, windowMs: 60_000 });
    const brandId = String(formData.get("brandId") ?? "");
    const result = await syncBrandProducts(ctx, brandId);
    revalidatePath(`/brands/${brandId}`);
    return {
      success: `Synced ${result.synced} product(s) — store reports ${result.storeProductCount} total.`,
    };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}
