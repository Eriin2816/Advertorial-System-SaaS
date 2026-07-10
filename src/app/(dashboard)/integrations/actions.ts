"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCtxOrThrow } from "@/server/auth/session";
import { upsertIntegration } from "@/server/services/integrations";
import { toUserMessage } from "@/server/lib/errors";
import { checkRateLimit, RATE_LIMITS } from "@/server/lib/rateLimit";

export type FormState = { error?: string; success?: string } | undefined;

const providerSchema = z.enum(["slack", "anthropic", "shopify", "figma"]);

export async function saveIntegrationAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const ctx = await getCtxOrThrow();
    checkRateLimit(`mutation:${ctx.userId}`, RATE_LIMITS.mutation);

    const provider = providerSchema.safeParse(formData.get("provider"));
    if (!provider.success) return { error: "Unknown provider." };

    const credentials = String(formData.get("credentials") ?? "").trim();
    const config: Record<string, string> = {};
    for (const [key, value] of formData.entries()) {
      if (key.startsWith("config_") && typeof value === "string" && value.trim()) {
        config[key.replace("config_", "")] = value.trim().slice(0, 500);
      }
    }

    if (credentials.length > 1000) {
      return { error: "Credential value is too long." };
    }

    await upsertIntegration(ctx, provider.data, {
      config,
      credentials: credentials || undefined,
    });

    revalidatePath("/integrations");
    return {
      success: credentials
        ? "Saved — credential encrypted at rest."
        : "Configuration saved.",
    };
  } catch (err) {
    return { error: toUserMessage(err) };
  }
}
