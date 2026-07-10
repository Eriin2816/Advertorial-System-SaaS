"use server";

import { revalidatePath } from "next/cache";
import { getCtxOrThrow } from "@/server/auth/session";
import {
  createDraftPage,
  publishPage,
  unpublishPage,
} from "@/server/services/publishing";
import { toUserMessage } from "@/server/lib/errors";
import { checkRateLimit } from "@/server/lib/rateLimit";

export type FormState = { error?: string; success?: string } | undefined;

const LIMIT = { limit: 10, windowMs: 60_000 };

export async function createDraftPageAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`publish:${ctx.userId}`, LIMIT);
    const draftId = String(formData.get("draftId") ?? "");
    const record = await createDraftPage(ctx, draftId);
    revalidatePath("/shopify");
    return {
      success: `Created hidden Shopify page “${record.title}” (handle: ${record.handle}). Publish it below when ready.`,
    };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function publishPageAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`publish:${ctx.userId}`, LIMIT);
    const pageRecordId = String(formData.get("pageRecordId") ?? "");
    const { liveUrl } = await publishPage(ctx, pageRecordId);
    revalidatePath("/shopify");
    revalidatePath("/drafts");
    return { success: `Published — live at ${liveUrl}` };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function unpublishPageAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`publish:${ctx.userId}`, LIMIT);
    const pageRecordId = String(formData.get("pageRecordId") ?? "");
    await unpublishPage(ctx, pageRecordId);
    revalidatePath("/shopify");
    return { success: "Page unpublished (rolled back to hidden)." };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}
