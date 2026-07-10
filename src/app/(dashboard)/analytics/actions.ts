"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCtxOrThrow } from "@/server/auth/session";
import {
  importAdMetrics,
  parseAdMetricsCsv,
} from "@/server/services/adMetrics";
import { toUserMessage } from "@/server/lib/errors";
import { checkRateLimit, RATE_LIMITS } from "@/server/lib/rateLimit";
import { AD_SOURCES } from "@/shared/types";

export type FormState = { error?: string; success?: string } | undefined;

export async function importAdMetricsAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);
    const parsed = z
      .object({
        brandId: z.string().uuid("Pick a brand."),
        source: z.enum(AD_SOURCES),
        csv: z.string().min(10, "Paste CSV rows (header + data)."),
      })
      .safeParse({
        brandId: formData.get("brandId"),
        source: formData.get("source"),
        csv: formData.get("csv"),
      });
    if (!parsed.success) return { error: parsed.error.issues[0].message };

    const rows = parseAdMetricsCsv(parsed.data.csv);
    const { imported } = await importAdMetrics(ctx, {
      brandId: parsed.data.brandId,
      source: parsed.data.source,
      rows,
    });
    revalidatePath("/analytics");
    return { success: `Imported ${imported} row(s) tagged ${parsed.data.source}.` };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}
