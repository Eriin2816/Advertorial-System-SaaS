import { resolveCredential } from "@/server/services/integrations";
import { IntegrationError } from "@/server/lib/errors";
import { withRetry } from "@/server/lib/retry";

/**
 * Figma adapter (Module 8, Phase 3 scope).
 *
 * Honest capability note: Figma's REST API cannot CREATE design content —
 * that requires a Figma plugin running inside the editor (tracked for
 * Phase 4 alongside Figma MCP write support). What the API does support is
 * comments, so the handoff push posts the package summary + links as a
 * comment on the target file, which notifies the design team in-context.
 * Token needs the file_comments:write scope (classic PATs have it).
 */

export interface FigmaConfig {
  token: string;
  defaultFileKey: string | null;
}

export async function figmaForOrg(orgId: string): Promise<FigmaConfig | null> {
  const { credential, config } = await resolveCredential(
    orgId,
    "figma",
    "FIGMA_TOKEN",
  );
  if (!credential) return null;
  return { token: credential, defaultFileKey: config.defaultFileKey ?? null };
}

export async function postFigmaComment(
  cfg: FigmaConfig,
  fileKey: string,
  message: string,
): Promise<{ commentId: string }> {
  if (!/^[A-Za-z0-9]{10,60}$/.test(fileKey)) {
    throw new IntegrationError(
      "That doesn't look like a Figma file key (the id from figma.com/design/<key>/…).",
    );
  }
  return withRetry(
    "figma.postComment",
    async () => {
      const res = await fetch(
        `https://api.figma.com/v1/files/${fileKey}/comments`,
        {
          method: "POST",
          headers: {
            "X-Figma-Token": cfg.token,
            "content-type": "application/json",
          },
          body: JSON.stringify({ message: message.slice(0, 8000) }),
          signal: AbortSignal.timeout(15_000),
        },
      );
      if (res.status === 403 || res.status === 401) {
        throw new IntegrationError(
          "Figma rejected the token — it needs access to that file and the file_comments:write scope.",
          `figma ${res.status}`,
        );
      }
      if (res.status === 404) {
        throw new IntegrationError("Figma file not found — check the file key.");
      }
      if (!res.ok) {
        throw new IntegrationError(
          `Figma request failed (${res.status}).`,
          `figma ${res.status}`,
        );
      }
      const body = (await res.json()) as { id: string };
      return { commentId: body.id };
    },
    { attempts: 2, retryOn: (err) => !(err instanceof IntegrationError) },
  );
}
