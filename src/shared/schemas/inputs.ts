import { z } from "zod";
import type {
  Persona,
  CompetitorRef,
  Objection,
  ProofPoint,
  Angle,
  Offer,
} from "@/shared/types";
import { CLAIM_CATEGORIES } from "@/shared/types";

/**
 * Structured fields are edited as "one item per line" with `|` separators —
 * fast to edit, validated here, stored as typed JSONB.
 */

function lines(raw: string): string[] {
  return raw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

function parts(line: string): string[] {
  return line.split("|").map((p) => p.trim());
}

export function parsePersonas(raw: string): Persona[] {
  return lines(raw).map((line) => {
    const [name, description = "", pains = ""] = parts(line);
    return {
      name: name || "Unnamed persona",
      description,
      painPoints: pains.split(";").map((p) => p.trim()).filter(Boolean),
    };
  });
}
export function personasToText(items: Persona[]): string {
  return items
    .map((p) => `${p.name} | ${p.description} | ${p.painPoints.join("; ")}`)
    .join("\n");
}

export function parseCompetitors(raw: string): CompetitorRef[] {
  return lines(raw).map((line) => {
    const [name, url = "", notes = ""] = parts(line);
    return { name: name || "Unnamed", url, notes };
  });
}
export function competitorsToText(items: CompetitorRef[]): string {
  return items
    .map((c) => `${c.name} | ${c.url}${c.notes ? ` | ${c.notes}` : ""}`)
    .join("\n");
}

export function parseObjections(raw: string): Objection[] {
  return lines(raw).map((line) => {
    const [objection, response = ""] = parts(line);
    return { objection, response };
  });
}
export function objectionsToText(items: Objection[]): string {
  return items.map((o) => `${o.objection} | ${o.response}`).join("\n");
}

export function parseProofPoints(raw: string): ProofPoint[] {
  return lines(raw).map((line) => {
    const [claim, source = "", verified = ""] = parts(line);
    return {
      claim,
      source: source || "MISSING — requires human input",
      verified: verified.toLowerCase() === "yes",
    };
  });
}
export function proofPointsToText(items: ProofPoint[]): string {
  return items
    .map((p) => `${p.claim} | ${p.source} | ${p.verified ? "yes" : "no"}`)
    .join("\n");
}

export function parseAngles(raw: string): Angle[] {
  return lines(raw).map((line) => {
    const [name, description = ""] = parts(line);
    return { name, description };
  });
}
export function anglesToText(items: Angle[]): string {
  return items.map((a) => `${a.name} | ${a.description}`).join("\n");
}

export function parseOffers(raw: string): Offer[] {
  return lines(raw).map((line) => {
    const [name, structure = "", guarantee = ""] = parts(line);
    return { name, structure, guarantee };
  });
}
export function offersToText(items: Offer[]): string {
  return items
    .map((o) => `${o.name} | ${o.structure}${o.guarantee ? ` | ${o.guarantee}` : ""}`)
    .join("\n");
}

/* ── Zod input schemas ────────────────────────────────────────────────── */

export const brandInputSchema = z.object({
  name: z.string().min(1, "Brand name is required.").max(120),
  website: z.string().url("Enter a valid website URL.").max(500).or(z.literal("")),
  shopifyStoreUrl: z.string().max(500).default(""),
  brandVoice: z.string().max(10_000).default(""),
  complianceRules: z.string().max(10_000).default(""),
  personasText: z.string().max(20_000).default(""),
  competitorsText: z.string().max(20_000).default(""),
});
export type BrandInput = z.infer<typeof brandInputSchema>;

export const productNodeInputSchema = z.object({
  brandId: z.string().uuid("Pick a brand."),
  name: z.string().min(1, "Node name is required.").max(120),
  description: z.string().max(5_000).default(""),
  priceRange: z.string().max(200).default(""),
  specsText: z.string().max(10_000).default(""), // "key | value" lines
  objectionsText: z.string().max(20_000).default(""),
  proofPointsText: z.string().max(20_000).default(""),
  anglesText: z.string().max(20_000).default(""),
  offersText: z.string().max(20_000).default(""),
  researchNotes: z.string().max(20_000).default(""),
});
export type ProductNodeInput = z.infer<typeof productNodeInputSchema>;

export function parseSpecs(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of lines(raw)) {
    const [key, ...rest] = parts(line);
    if (key) out[key] = rest.join(" | ");
  }
  return out;
}
export function specsToText(specs: Record<string, string>): string {
  return Object.entries(specs)
    .map(([k, v]) => `${k} | ${v}`)
    .join("\n");
}

export const claimInputSchema = z.object({
  brandId: z.string().uuid("Pick a brand."),
  productNodeId: z.string().uuid().optional().or(z.literal("")),
  type: z.enum(["approved", "restricted"]),
  text: z.string().min(1, "Claim text is required.").max(1000),
  category: z.enum(CLAIM_CATEGORIES),
  substantiation: z.string().max(2000).default(""),
  notes: z.string().max(2000).default(""),
});
export type ClaimInput = z.infer<typeof claimInputSchema>;
