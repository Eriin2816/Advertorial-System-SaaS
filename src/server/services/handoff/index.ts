import type { AuthCtx } from "@/server/auth/permissions";
import { audit } from "@/server/services/audit";
import { getDraftWithVersions } from "@/server/services/drafts";
import type { AdvertorialContent } from "@/shared/schemas/advertorial";

/**
 * Module 8 — design handoff package. A Figma-MCP-ready structure (Phase 3
 * automation consumes the same JSON) plus a human-readable markdown doc.
 */

export interface HandoffPackage {
  meta: {
    draftId: string;
    version: number;
    brand: string;
    productNode: string;
    pageType: string;
    persona: string;
    angle: string;
    generatedAt: string;
    exportedAt: string;
    status: string;
  };
  copy: {
    title: string;
    headlineOptions: string[];
    hookOptions: string[];
    sections: {
      order: number;
      key: string;
      heading: string;
      body: string;
      designNotes: string;
      imagePromptSuggestion: string;
      wordCount: number;
    }[];
  };
  ctaHierarchy: {
    rank: number;
    label: string;
    placement: string;
    urgencyNote: string;
  }[];
  wireframe: {
    blocks: { order: number; type: string; ref: string }[];
    note: string;
  };
  assetRequirements: string[];
  designNotes: string;
  shopifyBuildNotes: string;
  complianceCallouts: string[];
  missingData: string[];
}

function buildAssetRequirements(content: AdvertorialContent): string[] {
  const assets = new Set<string>();
  assets.add("Brand logo (SVG) + typography tokens");
  content.sections.forEach((s, i) => {
    if (s.imagePromptSuggestion) {
      assets.add(`Section ${i + 1} (“${s.heading.slice(0, 40)}”): ${s.imagePromptSuggestion}`);
    }
  });
  if (content.proofUsed.length > 0) {
    assets.add("Proof/social-proof visual treatment (badges, review cards)");
  }
  assets.add(`CTA button set (${content.ctaBlocks.length} placements)`);
  return [...assets];
}

export async function buildHandoffPackage(
  ctx: AuthCtx,
  draftId: string,
  versionNumber?: number,
): Promise<{ pkg: HandoffPackage; markdown: string; filenameBase: string }> {
  const { draft, brandName, nodeName, versions } = await getDraftWithVersions(
    ctx,
    draftId,
  );
  const version =
    versions.find((v) => v.version === versionNumber) ?? versions[0];
  const content = version.content;

  const wireframeBlocks = [
    { order: 0, type: "hero", ref: "headlineOptions[0] + hookOptions[0]" },
    ...content.sections.map((s, i) => ({
      order: i + 1,
      type: s.key === "cta" ? "cta_band" : "content_section",
      ref: `sections[${i}] (${s.key})`,
    })),
    { order: content.sections.length + 1, type: "final_cta", ref: "ctaBlocks" },
  ];

  const highFlags = version.complianceFlags.filter(
    (f) => f.severity === "high" || f.severity === "critical",
  );

  const pkg: HandoffPackage = {
    meta: {
      draftId: draft.id,
      version: version.version,
      brand: brandName,
      productNode: nodeName,
      pageType: draft.pageType,
      persona: draft.persona,
      angle: draft.angle,
      generatedAt: version.createdAt.toISOString(),
      exportedAt: new Date().toISOString(),
      status: draft.status,
    },
    copy: {
      title: content.title,
      headlineOptions: content.headlineOptions,
      hookOptions: content.hookOptions,
      sections: content.sections.map((s, i) => ({
        order: i + 1,
        key: s.key,
        heading: s.heading,
        body: s.body,
        designNotes: s.designNotes,
        imagePromptSuggestion: s.imagePromptSuggestion,
        wordCount: s.body.split(/\s+/).filter(Boolean).length,
      })),
    },
    ctaHierarchy: content.ctaBlocks.map((c, i) => ({
      rank: i + 1,
      label: c.label,
      placement: c.placement,
      urgencyNote: c.urgencyNote,
    })),
    wireframe: {
      blocks: wireframeBlocks,
      note: `Flow template: ${draft.flowTemplate}. Desktop-first advertorial layout; sections stack on mobile.`,
    },
    assetRequirements: buildAssetRequirements(content),
    designNotes: content.designNotes,
    shopifyBuildNotes: content.shopifyBuildNotes,
    complianceCallouts: highFlags.map((f) => `[${f.severity}] ${f.detail}`),
    missingData: content.missingData,
  };

  const md = renderHandoffMarkdown(pkg);
  const filenameBase = `handoff-${brandName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-v${version.version}`;

  await audit(ctx, "draft.handoff_exported", {
    entityType: "draft",
    entityId: draftId,
    metadata: { version: version.version },
  });

  return { pkg, markdown: md, filenameBase };
}

function renderHandoffMarkdown(pkg: HandoffPackage): string {
  const L: string[] = [];
  L.push(`# Design Handoff — ${pkg.copy.title}`);
  L.push("");
  L.push(
    `**${pkg.meta.brand} → ${pkg.meta.productNode}** · ${pkg.meta.pageType.replaceAll("_", " ")} · v${pkg.meta.version} · persona: ${pkg.meta.persona}`,
  );
  L.push(`Angle: ${pkg.meta.angle}`);
  L.push("");

  if (pkg.complianceCallouts.length > 0) {
    L.push("> ⚠ **Compliance callouts (resolve before publish):**");
    pkg.complianceCallouts.forEach((c) => L.push(`> - ${c}`));
    L.push("");
  }
  if (pkg.missingData.length > 0) {
    L.push("> ❓ **Missing data (requires human input):**");
    pkg.missingData.forEach((m) => L.push(`> - ${m}`));
    L.push("");
  }

  L.push("## Headline options");
  pkg.copy.headlineOptions.forEach((h, i) => L.push(`${i + 1}. ${h}`));
  L.push("");
  L.push("## Hook options");
  pkg.copy.hookOptions.forEach((h, i) => L.push(`${i + 1}. ${h}`));
  L.push("");

  L.push("## Wireframe");
  pkg.wireframe.blocks.forEach((b) =>
    L.push(`${b.order}. \`${b.type}\` — ${b.ref}`),
  );
  L.push("");
  L.push(`_${pkg.wireframe.note}_`);
  L.push("");

  L.push("---");
  L.push("## Sections");
  for (const s of pkg.copy.sections) {
    L.push("");
    L.push(`### ${s.order}. ${s.heading}`);
    L.push(`_key: \`${s.key}\` · ${s.wordCount} words_`);
    L.push("");
    L.push(s.body);
    if (s.designNotes) {
      L.push("");
      L.push(`**Design:** ${s.designNotes}`);
    }
    if (s.imagePromptSuggestion) {
      L.push(`**Image prompt:** ${s.imagePromptSuggestion}`);
    }
  }

  L.push("");
  L.push("---");
  L.push("## CTA hierarchy");
  pkg.ctaHierarchy.forEach((c) =>
    L.push(
      `${c.rank}. **${c.label}** — ${c.placement}${c.urgencyNote ? ` (${c.urgencyNote})` : ""}`,
    ),
  );
  L.push("");

  L.push("## Asset requirements");
  pkg.assetRequirements.forEach((a) => L.push(`- ${a}`));
  L.push("");

  if (pkg.designNotes) {
    L.push("## Overall design notes");
    L.push(pkg.designNotes);
    L.push("");
  }
  if (pkg.shopifyBuildNotes) {
    L.push("## Shopify build notes");
    L.push(pkg.shopifyBuildNotes);
    L.push("");
  }

  L.push(
    `_Exported ${pkg.meta.exportedAt} from DashboardAI (draft ${pkg.meta.draftId}, status: ${pkg.meta.status})._`,
  );
  return L.join("\n");
}
