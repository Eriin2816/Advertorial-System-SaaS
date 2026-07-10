"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCtxOrThrow } from "@/server/auth/session";
import {
  archiveProductNode,
  createProductNode,
  updateProductNode,
} from "@/server/services/productNodes";
import { productNodeInputSchema } from "@/shared/schemas/inputs";
import { toUserMessage } from "@/server/lib/errors";
import { checkRateLimit, RATE_LIMITS } from "@/server/lib/rateLimit";

export type FormState = { error?: string } | undefined;

function parseForm(formData: FormData) {
  return productNodeInputSchema.safeParse({
    brandId: formData.get("brandId"),
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    priceRange: formData.get("priceRange") ?? "",
    specsText: formData.get("specsText") ?? "",
    objectionsText: formData.get("objectionsText") ?? "",
    proofPointsText: formData.get("proofPointsText") ?? "",
    anglesText: formData.get("anglesText") ?? "",
    offersText: formData.get("offersText") ?? "",
    researchNotes: formData.get("researchNotes") ?? "",
  });
}

export async function createNodeAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  let nodeId = "";
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const parsed = parseForm(formData);
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const node = await createProductNode(ctx, parsed.data);
    nodeId = node.id;
  } catch (err) {
    return { error: toUserMessage(err) };
  }
  revalidatePath("/product-nodes");
  redirect(`/product-nodes/${nodeId}`);
}

export async function updateNodeAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const nodeId = String(formData.get("nodeId") ?? "");
    const parsed = parseForm(formData);
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const rest = { ...parsed.data, brandId: undefined };
    delete rest.brandId;
    await updateProductNode(ctx, nodeId, rest);
    revalidatePath(`/product-nodes/${nodeId}`);
    revalidatePath("/product-nodes");
    return undefined;
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function archiveNodeAction(formData: FormData): Promise<void> {
  const ctx = await getCtxOrThrow();
  const nodeId = String(formData.get("nodeId") ?? "");
  await archiveProductNode(ctx, nodeId);
  revalidatePath("/product-nodes");
  redirect("/product-nodes");
}
