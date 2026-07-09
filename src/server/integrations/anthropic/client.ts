import Anthropic from "@anthropic-ai/sdk";
import { resolveCredential } from "@/server/services/integrations";
import { IntegrationError } from "@/server/lib/errors";

export const DEFAULT_MODEL = process.env.ANTHROPIC_MODEL ?? "claude-opus-4-8";

/**
 * Claude client for an org: org-stored key (Integrations page) first,
 * platform ANTHROPIC_API_KEY env fallback second.
 */
export async function anthropicClientForOrg(orgId: string): Promise<Anthropic> {
  const { credential } = await resolveCredential(
    orgId,
    "anthropic",
    "ANTHROPIC_API_KEY",
  );
  if (!credential) {
    throw new IntegrationError(
      "Claude API is not configured. Add an Anthropic API key in Integrations (or set ANTHROPIC_API_KEY).",
    );
  }
  return new Anthropic({ apiKey: credential, maxRetries: 2 });
}
