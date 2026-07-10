import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { organizations, users } from "./identity";
import { brands, productNodes } from "./brands";
import {
  draftStatusEnum,
  pageTypeEnum,
  approvalDecisionEnum,
  decidedViaEnum,
} from "./enums";
import type { ComplianceFlag } from "@/shared/types";
import type {
  AdvertorialContent,
  GenerationInputs,
} from "@/shared/schemas/advertorial";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
};

export const advertorialDrafts = pgTable(
  "advertorial_drafts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    productNodeId: uuid("product_node_id")
      .notNull()
      .references(() => productNodes.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    status: draftStatusEnum("status").default("draft_generated").notNull(),
    pageType: pageTypeEnum("page_type").notNull(),
    flowTemplate: text("flow_template").notNull(),
    persona: text("persona").notNull(),
    angle: text("angle").default("").notNull(),
    offer: text("offer").default("").notNull(),
    currentVersion: integer("current_version").default(1).notNull(),
    // Last Slack review-request message, so decisions update it in place.
    slackChannel: text("slack_channel"),
    slackMessageTs: text("slack_message_ts"),
    // Tokenized public preview link (/preview/[token]); generated on demand.
    shareToken: text("share_token").unique(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    ...timestamps,
  },
  (t) => [
    index("drafts_org_status_idx").on(t.orgId, t.status),
    index("drafts_brand_idx").on(t.brandId),
    index("drafts_node_idx").on(t.productNodeId),
  ],
);

export const draftVersions = pgTable(
  "draft_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    draftId: uuid("draft_id")
      .notNull()
      .references(() => advertorialDrafts.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    content: jsonb("content").$type<AdvertorialContent>().notNull(),
    markdownPreview: text("markdown_preview").default("").notNull(),
    generationInputs: jsonb("generation_inputs")
      .$type<GenerationInputs>()
      .notNull(),
    model: text("model").notNull(),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    revisionReason: text("revision_reason"),
    complianceFlags: jsonb("compliance_flags")
      .$type<ComplianceFlag[]>()
      .default([])
      .notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("draft_versions_draft_version_uq").on(t.draftId, t.version),
    index("draft_versions_org_idx").on(t.orgId),
  ],
);

export const approvals = pgTable(
  "approvals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    draftId: uuid("draft_id")
      .notNull()
      .references(() => advertorialDrafts.id, { onDelete: "cascade" }),
    versionId: uuid("version_id")
      .notNull()
      .references(() => draftVersions.id, { onDelete: "cascade" }),
    decision: approvalDecisionEnum("decision").notNull(),
    feedback: text("feedback"),
    decidedVia: decidedViaEnum("decided_via").notNull(),
    decidedByUserId: uuid("decided_by_user_id").references(() => users.id),
    slackUserId: text("slack_user_id"),
    slackUserName: text("slack_user_name"),
    slackChannel: text("slack_channel"),
    slackMessageTs: text("slack_message_ts"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("approvals_draft_idx").on(t.draftId),
    index("approvals_org_idx").on(t.orgId),
  ],
);
