import {
  requirePermission,
  type AuthCtx,
} from "@/server/auth/permissions";
import { audit } from "@/server/services/audit";
import { requireActiveOrgAccess } from "@/server/services/access";
import { getDraftWithVersions, transitionDraft } from "@/server/services/drafts";
import { figmaForOrg, postFigmaComment } from "@/server/integrations/figma/client";
import { IntegrationError, ValidationError } from "@/server/lib/errors";

/**
 * Module 8 — push the design handoff into Figma as a file comment and move
 * the draft to sent_to_design. (Creating actual Figma content requires a
 * plugin — Phase 4; see the adapter's capability note.)
 */
export async function sendHandoffToFigma(
  ctx: AuthCtx,
  draftId: string,
  fileKeyInput?: string,
) {
  requirePermission(ctx, "design:manage");
  await requireActiveOrgAccess(ctx.orgId);

  const { draft, brandName, nodeName, versions } = await getDraftWithVersions(
    ctx,
    draftId,
  );
  if (draft.status !== "approved_for_design" && draft.status !== "sent_to_design") {
    throw new ValidationError(
      "Only drafts in the design stage can be sent to Figma.",
    );
  }
  const version = versions[0];

  const figma = await figmaForOrg(ctx.orgId);
  if (!figma) {
    throw new IntegrationError(
      "Figma isn't configured — add a personal access token in Integrations.",
    );
  }
  const fileKey = (fileKeyInput?.trim() || figma.defaultFileKey || "").trim();
  if (!fileKey) {
    throw new ValidationError(
      "Provide a Figma file key (or set a default in Integrations).",
    );
  }

  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const content = version.content;
  const message = [
    `📦 Design handoff from AdvertsAI — ${brandName} → ${nodeName}`,
    ``,
    `“${content.title}” (v${version.version}, ${draft.pageType.replaceAll("_", " ")}, persona: ${draft.persona})`,
    `${content.sections.length} sections · ${content.ctaBlocks.length} CTA placements · ${content.sections.filter((s) => s.imagePromptSuggestion).length} image slots`,
    content.designNotes ? `Design notes: ${content.designNotes.slice(0, 400)}` : "",
    ``,
    `Full package (wireframe, copy, image prompts, asset list):`,
    `• Markdown: ${appUrl}/api/drafts/${draft.id}/handoff?format=md&v=${version.version}`,
    `• JSON: ${appUrl}/api/drafts/${draft.id}/handoff?format=json&v=${version.version}`,
    `• Draft: ${appUrl}/drafts/${draft.id}`,
  ]
    .filter(Boolean)
    .join("\n");

  const { commentId } = await postFigmaComment(figma, fileKey, message);

  if (draft.status === "approved_for_design") {
    await transitionDraft(ctx, draftId, "sent_to_design");
  }

  await audit(ctx, "figma.handoff_sent", {
    entityType: "draft",
    entityId: draftId,
    metadata: { fileKey, commentId, version: version.version },
  });

  return { fileKey, commentId };
}
