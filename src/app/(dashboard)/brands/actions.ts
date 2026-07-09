"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCtxOrThrow } from "@/server/auth/session";
import {
  archiveBrand,
  createBrand,
  updateBrand,
} from "@/server/services/brands";
import { brandInputSchema } from "@/shared/schemas/inputs";
import { toUserMessage } from "@/server/lib/errors";
import { checkRateLimit, RATE_LIMITS } from "@/server/lib/rateLimit";

export type FormState = { error?: string } | undefined;

function parseForm(formData: FormData) {
  return brandInputSchema.safeParse({
    name: formData.get("name"),
    website: formData.get("website") ?? "",
    shopifyStoreUrl: formData.get("shopifyStoreUrl") ?? "",
    brandVoice: formData.get("brandVoice") ?? "",
    complianceRules: formData.get("complianceRules") ?? "",
    personasText: formData.get("personasText") ?? "",
    competitorsText: formData.get("competitorsText") ?? "",
  });
}

export async function createBrandAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  let brandId = "";
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const parsed = parseForm(formData);
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const brand = await createBrand(ctx, parsed.data);
    brandId = brand.id;
  } catch (err) {
    return { error: toUserMessage(err) };
  }
  revalidatePath("/brands");
  redirect(`/brands/${brandId}`);
}

export async function updateBrandAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const brandId = String(formData.get("brandId") ?? "");
    const parsed = parseForm(formData);
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    await updateBrand(ctx, brandId, parsed.data);
    revalidatePath(`/brands/${brandId}`);
    revalidatePath("/brands");
    return undefined; // success — form shows saved state
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function archiveBrandAction(formData: FormData): Promise<void> {
  const ctx = await getCtxOrThrow();
  const brandId = String(formData.get("brandId") ?? "");
  await archiveBrand(ctx, brandId);
  revalidatePath("/brands");
  redirect("/brands");
}
