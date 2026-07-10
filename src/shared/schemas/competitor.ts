import { z } from "zod";

/**
 * Structured output contract for Claude's competitor page analysis (Module 4C).
 * Extracted from fetched page text — the model must only report what is
 * present in the source text, never infer performance or invent claims.
 */

export const CompetitorAnalysisSchema = z.object({
  pageSummary: z.string().min(1).max(2000),
  hooks: z.array(z.string().min(1).max(500)).max(10).default([]),
  headlines: z.array(z.string().min(1).max(300)).max(10).default([]),
  ctas: z.array(z.string().min(1).max(200)).max(10).default([]),
  claims: z.array(z.string().min(1).max(500)).max(15).default([]),
  offerStructure: z.string().max(1000).default(""),
  guarantee: z.string().max(500).default(""),
  pageFlow: z
    .array(
      z.object({
        section: z.string().min(1).max(120),
        purpose: z.string().max(300),
      }),
    )
    .max(20)
    .default([]),
  proofElements: z.array(z.string().min(1).max(400)).max(15).default([]),
  personaTargeting: z.string().max(1000).default(""),
  pricingPositioning: z.string().max(1000).default(""),
  complianceObservations: z
    .array(z.string().min(1).max(400))
    .max(10)
    .default([]),
});

export type CompetitorAnalysis = z.infer<typeof CompetitorAnalysisSchema>;
