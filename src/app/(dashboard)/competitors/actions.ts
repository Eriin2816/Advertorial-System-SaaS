"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCtxOrThrow } from "@/server/auth/session";
import {
  analyzeSnapshot,
  captureCompetitorPage,
  savePastedPageText,
} from "@/server/services/competitors";
import { importSnapshotAnalysis } from "@/server/services/training";
import { toUserMessage } from "@/server/lib/errors";
import { checkRateLimit, RATE_LIMITS } from "@/server/lib/rateLimit";

export type FormState = { error?: string; success?: string } | undefined;

export async function capturePageAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`capture:${ctx.userId}`, { limit: 10, windowMs: 60_000 });
    const parsed = z
      .object({
        brandId: z.string().uuid("Pick a brand."),
        competitorName: z.string().min(1, "Competitor name is required.").max(120),
        url: z.string().url("Enter a valid URL.").max(2000),
      })
      .safeParse({
        brandId: formData.get("brandId"),
        competitorName: formData.get("competitorName"),
        url: formData.get("url"),
      });
    if (!parsed.success) return { error: parsed.error.issues[0].message };

    const snapshot = await captureCompetitorPage(ctx, parsed.data);
    revalidatePath("/competitors");
    if (snapshot.status === "fetched") {
      return { success: `Captured ${snapshot.extractedText?.length ?? 0} characters — ready to analyze.` };
    }
    return {
      error:
        snapshot.error ??
        "Fetch didn't complete — open the snapshot to paste the page text manually.",
    };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function pasteTextAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const snapshotId = String(formData.get("snapshotId") ?? "");
    const text = String(formData.get("text") ?? "");
    await savePastedPageText(ctx, snapshotId, text);
    revalidatePath(`/competitors/${snapshotId}`);
    revalidatePath("/competitors");
    return { success: "Text saved — ready to analyze." };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function analyzeAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`generation:${ctx.userId}`, RATE_LIMITS.generation);
    const snapshotId = String(formData.get("snapshotId") ?? "");
    await analyzeSnapshot(ctx, snapshotId);
    revalidatePath(`/competitors/${snapshotId}`);
    revalidatePath("/competitors");
    return { success: "Analysis complete." };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function importAnalysisAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const snapshotId = String(formData.get("snapshotId") ?? "");
    const { created } = await importSnapshotAnalysis(ctx, snapshotId);
    revalidatePath("/research");
    return {
      success: `Imported ${created} candidate item(s) into the Research Library.`,
    };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function monitorNowAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`monitor:${ctx.userId}`, { limit: 3, windowMs: 60_000 });
    const brandId = String(formData.get("brandId") ?? "");
    const { monitorBrandCompetitors } = await import(
      "@/server/services/competitors"
    );
    const result = await monitorBrandCompetitors(ctx, brandId);
    revalidatePath("/competitors");
    return {
      success: `Monitored ${result.checked} tracked page(s) — ${result.changed} change(s) detected.`,
    };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}
