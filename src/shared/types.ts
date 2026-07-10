// Shared domain types used by both the Drizzle schema ($type) and the UI.

export interface Persona {
  name: string;
  description: string;
  painPoints: string[];
}

export interface CompetitorRef {
  name: string;
  url: string;
  notes?: string;
}

export interface Objection {
  objection: string;
  response: string;
}

export interface ProofPoint {
  claim: string;
  source: string; // "MISSING — requires human input" when unverified
  verified: boolean;
}

export interface Angle {
  name: string;
  description: string;
  performanceNote?: string;
}

export interface Offer {
  name: string;
  structure: string;
  guarantee?: string;
}

export interface ProductData {
  priceRange?: string;
  specs?: Record<string, string>;
  imageRefs?: string[];
  shopifyProductIds?: string[];
  notes?: string;
}

export interface ComplianceFlag {
  type:
    | "restricted_claim"
    | "sensitive_category"
    | "unapproved_claim"
    | "missing_data"
    | "model_flagged";
  severity: "low" | "medium" | "high" | "critical";
  detail: string;
  excerpt?: string;
}

export interface UtmParams {
  source?: string;
  medium?: string;
  campaign?: string;
  content?: string;
  term?: string;
}

export const MEMBER_ROLES = [
  "super_admin",
  "admin",
  "strategist",
  "copy_reviewer",
  "designer",
  "developer",
  "viewer",
  "client_reviewer",
] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export const DRAFT_STATUSES = [
  "draft_generated",
  "sent_for_review",
  "approved",
  "rejected",
  "revision_requested",
  "revised",
  "approved_for_design",
  "sent_to_design",
  "ready_for_shopify",
  "published",
  "archived",
] as const;
export type DraftStatus = (typeof DRAFT_STATUSES)[number];

export const PAGE_TYPES = [
  "advertorial",
  "listicle",
  "quiz",
  "bundle",
  "sales",
  "upsell",
  "problem_solution",
  "review_comparison",
] as const;
export type PageType = (typeof PAGE_TYPES)[number];

export const CLAIM_CATEGORIES = [
  "general",
  "health",
  "medical",
  "clinical",
  "financial",
  "weight_loss",
  "legal",
  "performance",
] as const;
export type ClaimCategory = (typeof CLAIM_CATEGORIES)[number];

/** Categories that force high/critical risk and explicit human approval. */
export const SENSITIVE_CLAIM_CATEGORIES: ClaimCategory[] = [
  "health",
  "medical",
  "clinical",
  "financial",
  "weight_loss",
  "legal",
];

/* ── Phase 2: Module 5 training data ─────────────────────────────────── */

export const TRAINING_ITEM_TYPES = [
  "hook",
  "persona",
  "angle",
  "cta",
  "claim",
  "proof",
  "objection",
  "mechanism",
  "benefit",
  "demonstration",
  "offer",
  "guarantee",
  "social_proof",
  "flow_template",
] as const;
export type TrainingItemType = (typeof TRAINING_ITEM_TYPES)[number];

export const TRAINING_SOURCES = [
  "internal_winner",
  "competitor",
  "manual",
  "ai_extracted",
] as const;
export type TrainingSource = (typeof TRAINING_SOURCES)[number];

export const TRAINING_STATUSES = [
  "candidate",
  "approved",
  "rejected",
  "archived",
] as const;
export type TrainingStatus = (typeof TRAINING_STATUSES)[number];

export const SNAPSHOT_STATUSES = [
  "pending",
  "fetched",
  "blocked",
  "failed",
  "analyzed",
  "manual",
] as const;
export type SnapshotStatus = (typeof SNAPSHOT_STATUSES)[number];

export const JOB_STATUSES = [
  "queued",
  "running",
  "succeeded",
  "failed",
] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

/* ── Phase 3: experiments & publishing ───────────────────────────────── */

export const EXPERIMENT_STATUSES = [
  "draft",
  "running",
  "stopped",
  "concluded",
] as const;
export type ExperimentStatus = (typeof EXPERIMENT_STATUSES)[number];

/* ── Phase 4: ad performance data (Module 4D) ────────────────────────── */

export const AD_SOURCES = ["meta", "google", "manual"] as const;
export type AdSource = (typeof AD_SOURCES)[number];

export const SHOPIFY_PAGE_STATUSES = [
  "draft_created",
  "published",
  "unpublished",
  "deleted",
  "error",
] as const;
export type ShopifyPageStatus = (typeof SHOPIFY_PAGE_STATUSES)[number];

export const ANALYTICS_EVENTS = [
  "page_view",
  "advertorial_view",
  "cta_click",
  "scroll_25",
  "scroll_50",
  "scroll_75",
  "scroll_100",
  "checkout_click",
  "add_to_cart",
  "purchase",
  "variant_assigned",
  "approval_submitted",
  "page_published",
] as const;
export type AnalyticsEventName = (typeof ANALYTICS_EVENTS)[number];
