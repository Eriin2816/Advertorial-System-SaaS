"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCtxOrThrow } from "@/server/auth/session";
import {
  createExperiment,
  declareWinner,
  startExperiment,
  stopExperiment,
} from "@/server/services/experiments";
import { toUserMessage } from "@/server/lib/errors";
import { checkRateLimit, RATE_LIMITS } from "@/server/lib/rateLimit";

export type FormState = { error?: string; success?: string } | undefined;

const createSchema = z.object({
  name: z.string().min(3, "Give the experiment a name.").max(200),
  hypothesis: z.string().max(2000).default(""),
  goalEvent: z.string().min(1),
  draftA: z.string().uuid("Pick variant A."),
  versionA: z.string().uuid("Pick a version for A."),
  draftB: z.string().uuid("Pick variant B."),
  versionB: z.string().uuid("Pick a version for B."),
  weightA: z.coerce.number().int().min(1).max(99).default(50),
});

export async function createExperimentAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  let experimentId = "";
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const parsed = createSchema.safeParse({
      name: formData.get("name"),
      hypothesis: formData.get("hypothesis") ?? "",
      goalEvent: formData.get("goalEvent"),
      draftA: formData.get("draftA"),
      versionA: formData.get("versionA"),
      draftB: formData.get("draftB"),
      versionB: formData.get("versionB"),
      weightA: formData.get("weightA") || 50,
    });
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const d = parsed.data;
    if (d.versionA === d.versionB) {
      return { error: "Variants A and B must be different versions." };
    }

    const experiment = await createExperiment(ctx, {
      name: d.name,
      hypothesis: d.hypothesis,
      goalEvent: d.goalEvent,
      variants: [
        { label: "A", draftId: d.draftA, versionId: d.versionA, weight: d.weightA },
        { label: "B", draftId: d.draftB, versionId: d.versionB, weight: 100 - d.weightA },
      ],
    });
    experimentId = experiment.id;
  } catch (err) {
    return { error: toUserMessage(err) };
  }
  revalidatePath("/experiments");
  redirect(`/experiments/${experimentId}`);
}

export async function startExperimentAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const id = String(formData.get("experimentId") ?? "");
    await startExperiment(ctx, id);
    revalidatePath(`/experiments/${id}`);
    revalidatePath("/experiments");
    return { success: "Experiment is running — share the assignment link." };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function stopExperimentAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const id = String(formData.get("experimentId") ?? "");
    await stopExperiment(ctx, id);
    revalidatePath(`/experiments/${id}`);
    revalidatePath("/experiments");
    return { success: "Experiment stopped." };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}

export async function declareWinnerAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const id = String(formData.get("experimentId") ?? "");
    const variantId = String(formData.get("variantId") ?? "");
    const note = String(formData.get("note") ?? "");
    await declareWinner(ctx, id, variantId, note);
    revalidatePath(`/experiments/${id}`);
    revalidatePath("/experiments");
    return { success: "Winner declared." };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}
