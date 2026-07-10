import { z } from "zod";

/**
 * The structured output contract for AI-generated advertorial copy.
 * Claude is prompted to emit exactly this shape; responses are strictly
 * validated before anything is persisted (one repair retry, then hard fail).
 */

export const SectionBlockSchema = z.object({
  key: z.string().min(1).max(80), // e.g. "hook", "problem", "mechanism"
  heading: z.string().min(1).max(300),
  body: z.string().min(1).max(8000),
  designNotes: z.string().max(2000).default(""),
  imagePromptSuggestion: z.string().max(1000).default(""),
});

export const CtaBlockSchema = z.object({
  label: z.string().min(1).max(200),
  placement: z.string().max(200), // e.g. "after_section:mechanism"
  urgencyNote: z.string().max(500).default(""),
});

export const ClaimUsageSchema = z.object({
  claimText: z.string().min(1).max(1000),
  /** id of the approved claim in the claims library; "unsourced" if the model could not map it */
  sourceClaimId: z.string().max(64),
});

export const ProofUsageSchema = z.object({
  proofText: z.string().min(1).max(1000),
  source: z.string().max(500), // must come from provided proof points, never invented
});

export const ModelComplianceNoteSchema = z.object({
  concern: z.string().min(1).max(1000),
  severity: z.enum(["low", "medium", "high", "critical"]),
  excerpt: z.string().max(500).default(""),
});

export const AdvertorialContentSchema = z.object({
  title: z.string().min(1).max(300),
  mainAngle: z.string().min(1).max(500),
  persona: z.string().min(1).max(200),
  headlineOptions: z.array(z.string().min(1).max(300)).min(3).max(8),
  hookOptions: z.array(z.string().min(1).max(1000)).min(2).max(6),
  sections: z.array(SectionBlockSchema).min(3).max(15),
  ctaBlocks: z.array(CtaBlockSchema).min(1).max(6),
  claimsUsed: z.array(ClaimUsageSchema).default([]),
  proofUsed: z.array(ProofUsageSchema).default([]),
  complianceNotes: z.array(ModelComplianceNoteSchema).default([]),
  designNotes: z.string().max(4000).default(""),
  shopifyBuildNotes: z.string().max(4000).default(""),
  /** Data the model needed but did not have — rendered as explicit placeholders. */
  missingData: z.array(z.string().max(500)).default([]),
});

export type AdvertorialContent = z.infer<typeof AdvertorialContentSchema>;
export type SectionBlock = z.infer<typeof SectionBlockSchema>;

/** Inputs captured for every generation run (stored on the draft version). */
export const GenerationInputsSchema = z.object({
  brandId: z.string().uuid(),
  productNodeId: z.string().uuid(),
  pageType: z.enum([
    "advertorial",
    "listicle",
    "quiz",
    "bundle",
    "sales",
    "upsell",
    "problem_solution",
    "review_comparison",
  ]),
  flowTemplate: z.string().min(1).max(100),
  persona: z.string().min(1).max(200),
  angle: z.string().max(500).default(""),
  offer: z.string().max(500).default(""),
  tone: z.string().max(200).default("confident, direct-response, trustworthy"),
  desiredLength: z.enum(["short", "medium", "long"]).default("medium"),
  funnelStage: z.enum(["cold", "warm", "hot"]).default("cold"),
  trafficSource: z.string().max(100).default("paid_social"),
  performanceObjective: z.string().max(300).default("maximize conversion rate"),
  additionalInstructions: z.string().max(2000).default(""),
  revisionReason: z.string().max(2000).optional(),
  /** Approved training items injected into this generation (recorded, not user-set). */
  trainingItemIds: z.array(z.string().uuid()).max(50).optional(),
});

export type GenerationInputs = z.infer<typeof GenerationInputsSchema>;

export const FLOW_TEMPLATES: Record<string, string> = {
  hook_retain_sell_demo:
    "Hook → Retain → Sell → Demo: open with a scroll-stopping hook, retain with story/problem agitation, sell with mechanism + proof, close with demonstration and CTA.",
  classic_advertorial:
    "Editorial-style advertorial: headline, discovery narrative, problem, mechanism, proof, social proof, offer reveal, CTA.",
  listicle: "Numbered list of reasons/benefits, each with proof, CTA between items and at end.",
  problem_solution: "Problem agitation → failed alternatives → solution mechanism → proof → offer → CTA.",
  review_comparison: "Honest review/comparison structure with pros/cons, verdict, and CTA.",
};
