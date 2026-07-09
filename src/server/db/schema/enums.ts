import { pgEnum } from "drizzle-orm/pg-core";
import {
  MEMBER_ROLES,
  DRAFT_STATUSES,
  PAGE_TYPES,
  CLAIM_CATEGORIES,
} from "@/shared/types";

export const memberRoleEnum = pgEnum("member_role", MEMBER_ROLES);
export const invitationStatusEnum = pgEnum("invitation_status", [
  "pending",
  "accepted",
  "revoked",
  "expired",
]);
export const entityStatusEnum = pgEnum("entity_status", ["active", "archived"]);
export const claimTypeEnum = pgEnum("claim_type", ["approved", "restricted"]);
export const claimCategoryEnum = pgEnum("claim_category", CLAIM_CATEGORIES);
export const riskLevelEnum = pgEnum("risk_level", [
  "low",
  "medium",
  "high",
  "critical",
]);
export const draftStatusEnum = pgEnum("draft_status", DRAFT_STATUSES);
export const pageTypeEnum = pgEnum("page_type", PAGE_TYPES);
export const approvalDecisionEnum = pgEnum("approval_decision", [
  "approved",
  "rejected",
  "revision_requested",
]);
export const decidedViaEnum = pgEnum("decided_via", ["slack", "dashboard"]);
export const actorTypeEnum = pgEnum("actor_type", ["user", "system", "slack"]);
export const integrationProviderEnum = pgEnum("integration_provider", [
  "slack",
  "anthropic",
  "shopify",
  "figma",
  "foreplay",
  "openpanel",
]);
export const integrationStatusEnum = pgEnum("integration_status", [
  "unconfigured",
  "active",
  "error",
  "disabled",
]);
