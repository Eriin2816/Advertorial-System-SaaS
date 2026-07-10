"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCtxOrThrow } from "@/server/auth/session";
import {
  createTrainingItem,
  setTrainingItemStatus,
  updateTrainingItemPerformance,
} from "@/server/services/training";
import { toUserMessage } from "@/server/lib/errors";
import { checkRateLimit, RATE_LIMITS } from "@/server/lib/rateLimit";
import {
  TRAINING_ITEM_TYPES,
  TRAINING_STATUSES,
} from "@/shared/types";

export type FormState = { error?: string; success?: string } | undefined;

const createSchema = z.object({
  brandId: z.string().uuid("Pick a brand."),
  productNodeId: z.string().uuid().optional().or(z.literal("")),
  type: z.enum(TRAINING_ITEM_TYPES),
  content: z.string().min(3, "Content is required.").max(4000),
  sourceRef: z.string().max(500).default(""),
  performanceScore: z.string().default(""),
  performanceNote: z.string().max(1000).default(""),
  complianceNotes: z.string().max(1000).default(""),
  isInternalWinner: z.string().optional(),
});

export async function createTrainingItemAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const parsed = createSchema.safeParse({
      brandId: formData.get("brandId"),
      productNodeId: formData.get("productNodeId") ?? "",
      type: formData.get("type"),
      content: formData.get("content"),
      sourceRef: formData.get("sourceRef") ?? "",
      performanceScore: formData.get("performanceScore") ?? "",
      performanceNote: formData.get("performanceNote") ?? "",
      complianceNotes: formData.get("complianceNotes") ?? "",
      isInternalWinner: formData.get("isInternalWinner") ?? undefined,
    });
    if (!parsed.success) return { error: parsed.error.issues[0].message };

    const score = parsed.data.performanceScore.trim()
      ? Number(parsed.data.performanceScore)
      : null;
    if (score != null && (!Number.isFinite(score) || score < 0 || score > 100)) {
      return { error: "Performance score must be a number 0–100." };
    }

    await createTrainingItem(ctx, {
      brandId: parsed.data.brandId,
      productNodeId: parsed.data.productNodeId || null,
      type: parsed.data.type,
      content: parsed.data.content,
      source: parsed.data.isInternalWinner ? "internal_winner" : "manual",
      sourceRef: parsed.data.sourceRef || undefined,
      performanceScore: score,
      performanceNote: parsed.data.performanceNote || undefined,
      complianceNotes: parsed.data.complianceNotes || undefined,
    });
    revalidatePath("/research");
    return { success: "Added to the research library as a candidate." };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function setItemStatusAction(formData: FormData): Promise<void> {
  const ctx = await getCtxOrThrow();
  checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
  const itemId = String(formData.get("itemId") ?? "");
  const status = String(formData.get("status") ?? "");
  const feedback = String(formData.get("feedback") ?? "").trim() || undefined;
  if (!TRAINING_STATUSES.includes(status as (typeof TRAINING_STATUSES)[number])) return;
  await setTrainingItemStatus(
    ctx,
    itemId,
    status as (typeof TRAINING_STATUSES)[number],
    feedback,
  );
  revalidatePath("/research");
}

export async function updatePerformanceAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const itemId = String(formData.get("itemId") ?? "");
    const raw = String(formData.get("performanceScore") ?? "").trim();
    const score = raw ? Number(raw) : null;
    if (score != null && (!Number.isFinite(score) || score < 0 || score > 100)) {
      return { error: "Score must be 0–100." };
    }
    await updateTrainingItemPerformance(ctx, itemId, {
      performanceScore: score,
      performanceNote:
        String(formData.get("performanceNote") ?? "").trim() || undefined,
    });
    revalidatePath("/research");
    return { success: "Performance updated." };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}
