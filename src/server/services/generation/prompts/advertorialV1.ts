import type { GenerationInputs } from "@/shared/schemas/advertorial";
import { FLOW_TEMPLATES } from "@/shared/schemas/advertorial";
import type { schema } from "@/server/db/client";

// v2: injects approved research-library items as internal winning examples.
export const PROMPT_VERSION = "advertorial-v2";

type Brand = typeof schema.brands.$inferSelect;
type ProductNode = typeof schema.productNodes.$inferSelect;
type Claim = typeof schema.claims.$inferSelect;
type TrainingItem = typeof schema.trainingItems.$inferSelect;

const LENGTH_GUIDE: Record<string, string> = {
  short: "600–900 words of body copy across 3–5 sections",
  medium: "1000–1600 words of body copy across 5–8 sections",
  long: "1800–2800 words of body copy across 7-12 sections",
};

export function buildSystemPrompt(brand: Brand): string {
  return `You are a senior direct-response copywriter producing production-ready advertorial copy for the brand "${brand.name}".

<brand_voice>
${brand.brandVoice || "(No brand voice defined — use a clear, trustworthy direct-response voice.)"}
</brand_voice>

<compliance_rules>
${brand.complianceRules || "(No brand-specific rules provided.)"}
</compliance_rules>

Non-negotiable rules:
1. CLAIMS: You may only make product claims that appear in the <approved_claims> list. Reference each used claim by its id in claimsUsed. Never make claims from the <restricted_claims> list or anything equivalent in meaning.
2. PROOF: Only cite proof that appears in <proof_points> and is marked verified=true. Never invent statistics, reviews, awards, clinical results, or endorsements. Unverified proof may inspire an angle but must not be stated as fact.
3. MISSING DATA: When copy needs a fact you don't have (price, warranty terms, spec), write the literal placeholder "[MISSING — requires human input: <what is needed>]" in the copy and add an entry to missingData.
4. COMPLIANCE FLAGS: If any copy you write could be read as a health, medical, clinical, financial, weight-loss, or legal claim, list it in complianceNotes with severity.
5. HONESTY: No fabricated urgency, fake scarcity, or invented testimonials. Typical-results framing for any outcome language.
6. Write like a human editorial piece, not an ad. The reader should feel informed, not hustled.`;
}

export function buildUserPrompt(args: {
  brand: Brand;
  node: ProductNode;
  approvedClaims: Claim[];
  restrictedClaims: Claim[];
  inputs: GenerationInputs;
  trainingExamples?: TrainingItem[];
  previousFeedback?: string;
}): string {
  const { brand, node, approvedClaims, restrictedClaims, inputs } = args;

  const persona =
    [...brand.targetPersonas, ...node.personas].find(
      (p) => p.name === inputs.persona,
    ) ?? null;

  const flowDescription =
    FLOW_TEMPLATES[inputs.flowTemplate] ?? inputs.flowTemplate;

  const sections: string[] = [];

  sections.push(`<task>
Write a ${inputs.pageType.replaceAll("_", " ")} for ${brand.name} — ${node.name}.
Page flow: ${flowDescription}
Target length: ${LENGTH_GUIDE[inputs.desiredLength]}.
Tone: ${inputs.tone}.
Funnel stage: ${inputs.funnelStage} traffic from ${inputs.trafficSource}.
Performance objective: ${inputs.performanceObjective}.
${inputs.angle ? `Lead angle to build around: ${inputs.angle}` : "Choose the strongest angle from <angles>."}
${inputs.offer ? `Offer to feature: ${inputs.offer}` : ""}
</task>`);

  sections.push(`<product>
Name: ${node.name}
Description: ${node.description || "(none)"}
Price range: ${node.productData.priceRange ?? "MISSING"}
Specs:
${Object.entries(node.productData.specs ?? {})
  .map(([k, v]) => `- ${k}: ${v}`)
  .join("\n") || "- (none provided)"}
</product>`);

  sections.push(`<target_persona>
${persona ? `${persona.name}: ${persona.description}\nPain points:\n${persona.painPoints.map((p) => `- ${p}`).join("\n")}` : `${inputs.persona} (no stored profile — infer carefully, do not invent demographics as facts)`}
</target_persona>`);

  if (node.angles.length > 0) {
    sections.push(`<angles>
${node.angles.map((a) => `- ${a.name}: ${a.description}`).join("\n")}
</angles>`);
  }

  if (node.objections.length > 0) {
    sections.push(`<objections_to_handle>
${node.objections.map((o) => `- "${o.objection}" → ${o.response || "MISSING response — address carefully without new claims"}`).join("\n")}
</objections_to_handle>`);
  }

  sections.push(`<proof_points>
${
  node.proofPoints.length > 0
    ? node.proofPoints
        .map((p) => `- [verified=${p.verified}] ${p.claim} (source: ${p.source})`)
        .join("\n")
    : "(none provided — cite no proof; use placeholders where proof is expected)"
}
</proof_points>`);

  sections.push(`<approved_claims>
${
  args.approvedClaims.length > 0
    ? approvedClaims
        .map((c) => `- id=${c.id} [${c.category}] ${c.text}`)
        .join("\n")
    : "(none — write descriptively without product claims and flag this in missingData)"
}
</approved_claims>`);

  sections.push(`<restricted_claims>
NEVER state or imply any of these:
${
  restrictedClaims.length > 0
    ? restrictedClaims.map((c) => `- [${c.category}] ${c.text}`).join("\n")
    : "(none listed — still obey the brand compliance rules)"
}
</restricted_claims>`);

  if (node.offers.length > 0) {
    sections.push(`<offers>
${node.offers.map((o) => `- ${o.name}: ${o.structure}${o.guarantee ? ` | guarantee: ${o.guarantee}` : ""}`).join("\n")}
</offers>`);
  }

  if (args.trainingExamples && args.trainingExamples.length > 0) {
    const grouped = new Map<string, TrainingItem[]>();
    for (const item of args.trainingExamples) {
      const list = grouped.get(item.type) ?? [];
      list.push(item);
      grouped.set(item.type, list);
    }
    const lines = [...grouped.entries()]
      .map(([type, items]) => {
        const rendered = items
          .map((i) => {
            const perf =
              i.performanceScore != null
                ? ` (human-scored ${i.performanceScore}/100${i.performanceNote ? `: ${i.performanceNote}` : ""})`
                : "";
            const origin = i.source === "competitor" ? " [competitor reference]" : "";
            return `  - ${i.content}${perf}${origin}`;
          })
          .join("\n");
        return `${type.replaceAll("_", " ")}:\n${rendered}`;
      })
      .join("\n");
    sections.push(`<winning_examples>
Approved reference examples from the research library. Use them as style/structure
inspiration for what has worked — do NOT copy competitor material verbatim, and
never treat a competitor claim as usable (approved_claims remains the only claim source).
${lines}
</winning_examples>`);
  }

  if (inputs.additionalInstructions) {
    sections.push(`<additional_instructions>
${inputs.additionalInstructions}
</additional_instructions>`);
  }

  if (inputs.revisionReason) {
    sections.push(`<revision_request>
This is a revision of a previous draft. Reviewer feedback to address:
${inputs.revisionReason}
${args.previousFeedback ? `\nEarlier feedback history:\n${args.previousFeedback}` : ""}
</revision_request>`);
  }

  sections.push(`<output_requirements>
Produce the structured advertorial. Include 3–8 headline options, 2–6 hook options, section-by-section body copy with design notes and image prompt suggestions per section, 1–6 CTA blocks with placement, claimsUsed (with the claim ids you used), proofUsed (verified proof only), complianceNotes, overall designNotes, shopifyBuildNotes, and missingData.
</output_requirements>`);

  return sections.join("\n\n");
}
