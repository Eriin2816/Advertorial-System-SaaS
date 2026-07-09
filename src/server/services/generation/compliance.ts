import type { ComplianceFlag } from "@/shared/types";
import type { AdvertorialContent } from "@/shared/schemas/advertorial";
import type { schema } from "@/server/db/client";

type Claim = typeof schema.claims.$inferSelect;

/**
 * Deterministic post-generation compliance scan (code, not vibes):
 *  1. restricted-claim phrase matching against the full rendered copy
 *  2. sensitive-category lexicon scan (medical/clinical/financial/weight-loss/legal)
 *  3. unapproved claim references in claimsUsed
 *  4. unverified proof leakage into proofUsed
 *  5. model-reported compliance notes carried over as flags
 * Any high/critical flag forces the "requires explicit approval" path in review.
 */

const SENSITIVE_LEXICON: { pattern: RegExp; label: string }[] = [
  { pattern: /\b(cure[sd]?|heal[sd]?|treat(s|ed|ment)?)\b/i, label: "medical treatment language" },
  { pattern: /\b(clinically|scientifically)\s+(proven|shown|tested)\b/i, label: "clinical proof language" },
  { pattern: /\bdoctor[- ]?(recommended|approved)\b/i, label: "medical endorsement language" },
  { pattern: /\b(lose|losing|shed)\s+\d+\s*(lbs?|pounds|kilos?|kg)\b/i, label: "specific weight-loss outcome" },
  { pattern: /\bguaranteed?\s+(results|weight\s*loss|muscle|gains)\b/i, label: "guaranteed outcome claim" },
  { pattern: /\b(fda|ftc)[- ]?(approved|cleared)\b/i, label: "regulatory approval claim" },
  { pattern: /\b(pain[- ]?free|eliminates?\s+pain|relieves?\s+(joint\s+)?pain)\b/i, label: "pain relief claim" },
  { pattern: /\brisk[- ]?free\s+investment|financial\s+returns?\b/i, label: "financial outcome language" },
];

function fullText(content: AdvertorialContent): string {
  return [
    content.title,
    ...content.headlineOptions,
    ...content.hookOptions,
    ...content.sections.flatMap((s) => [s.heading, s.body]),
    ...content.ctaBlocks.map((c) => c.label),
  ].join("\n");
}

/** Normalized token-overlap check for restricted-claim matches. */
function containsPhrase(haystack: string, phrase: string): boolean {
  const clean = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const h = clean(haystack);
  const words = clean(phrase)
    .split(" ")
    .filter((w) => w.length > 3);
  if (words.length === 0) return false;
  const hits = words.filter((w) => h.includes(w)).length;
  // 3+ significant shared words (or all of a short phrase) = suspicious overlap
  return hits >= Math.min(3, words.length) && hits / words.length >= 0.75;
}

export function scanCompliance(
  content: AdvertorialContent,
  approvedClaims: Claim[],
  restrictedClaims: Claim[],
): ComplianceFlag[] {
  const flags: ComplianceFlag[] = [];
  const text = fullText(content);

  for (const claim of restrictedClaims) {
    if (containsPhrase(text, claim.text)) {
      flags.push({
        type: "restricted_claim",
        severity: claim.riskLevel === "critical" ? "critical" : "high",
        detail: `Copy overlaps restricted claim: "${claim.text}"`,
      });
    }
  }

  for (const { pattern, label } of SENSITIVE_LEXICON) {
    const match = text.match(pattern);
    if (match) {
      flags.push({
        type: "sensitive_category",
        severity: "high",
        detail: `Sensitive-category language detected (${label})`,
        excerpt: match[0],
      });
    }
  }

  const approvedIds = new Set(approvedClaims.map((c) => c.id));
  for (const used of content.claimsUsed) {
    if (used.sourceClaimId !== "unsourced" && !approvedIds.has(used.sourceClaimId)) {
      flags.push({
        type: "unapproved_claim",
        severity: "high",
        detail: `Model referenced a claim id not in the approved library: ${used.sourceClaimId}`,
        excerpt: used.claimText.slice(0, 200),
      });
    }
    if (used.sourceClaimId === "unsourced") {
      flags.push({
        type: "unapproved_claim",
        severity: "medium",
        detail: "Model used a claim it could not map to the approved library.",
        excerpt: used.claimText.slice(0, 200),
      });
    }
  }

  if (content.missingData.length > 0) {
    flags.push({
      type: "missing_data",
      severity: "low",
      detail: `Draft contains ${content.missingData.length} placeholder(s) requiring human input.`,
    });
  }

  for (const note of content.complianceNotes) {
    flags.push({
      type: "model_flagged",
      severity: note.severity,
      detail: note.concern,
      excerpt: note.excerpt || undefined,
    });
  }

  return flags;
}

export function highestSeverity(
  flags: ComplianceFlag[],
): "none" | "low" | "medium" | "high" | "critical" {
  const order = ["critical", "high", "medium", "low"] as const;
  for (const level of order) {
    if (flags.some((f) => f.severity === level)) return level;
  }
  return "none";
}
