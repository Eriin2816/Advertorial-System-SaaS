import { pgEnum } from "drizzle-orm/pg-core";
import {
  MEMBER_ROLES,
  DRAFT_STATUSES,
  PAGE_TYPES,
  CLAIM_CATEGORIES,
  TRAINING_ITEM_TYPES,
  TRAINING_SOURCES,
  TRAINING_STATUSES,
  SNAPSHOT_STATUSES,
  JOB_STATUSES,
  EXPERIMENT_STATUSES,
  SHOPIFY_PAGE_STATUSES,
  AD_SOURCES,
} from "@/shared/types";
import {
  ORG_ACCESS_STATUSES,
  TRIAL_NOTIFICATION_TYPES,
  FULL_ACCESS_REQUEST_STATUSES,
} from "@/shared/access";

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

/* ── Phase 2 ─────────────────────────────────────────────────────────── */
export const trainingItemTypeEnum = pgEnum(
  "training_item_type",
  TRAINING_ITEM_TYPES,
);
export const trainingSourceEnum = pgEnum("training_source", TRAINING_SOURCES);
export const trainingStatusEnum = pgEnum("training_status", TRAINING_STATUSES);
export const snapshotStatusEnum = pgEnum("snapshot_status", SNAPSHOT_STATUSES);
export const jobStatusEnum = pgEnum("job_status", JOB_STATUSES);

/* ── Phase 3 ─────────────────────────────────────────────────────────── */
export const experimentStatusEnum = pgEnum(
  "experiment_status",
  EXPERIMENT_STATUSES,
);
export const shopifyPageStatusEnum = pgEnum(
  "shopify_page_status",
  SHOPIFY_PAGE_STATUSES,
);

/* ── Phase 4 ─────────────────────────────────────────────────────────── */
export const adSourceEnum = pgEnum("ad_source", AD_SOURCES);

/* ── Trial / access (14-day free trial → manual full-access) ─────────── */
export const orgAccessStatusEnum = pgEnum(
  "org_access_status",
  ORG_ACCESS_STATUSES,
);
export const trialNotificationTypeEnum = pgEnum(
  "trial_notification_type",
  TRIAL_NOTIFICATION_TYPES,
);
export const fullAccessRequestStatusEnum = pgEnum(
  "full_access_request_status",
  FULL_ACCESS_REQUEST_STATUSES,
);
