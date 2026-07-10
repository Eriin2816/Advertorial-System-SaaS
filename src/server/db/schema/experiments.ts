import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  date,
  numeric,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { organizations, users } from "./identity";
import { brands, productNodes } from "./brands";
import { advertorialDrafts, draftVersions } from "./drafts";
import {
  adSourceEnum,
  experimentStatusEnum,
  shopifyPageStatusEnum,
} from "./enums";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
};

/**
 * Module 10 — experiments. Phase 3 runs A/B tests on tokenized preview URLs
 * (deterministic visitor assignment); Phase 4 extends to published Shopify
 * pages. Winners are declared manually first (spec), automation later.
 */
export const experiments = pgTable(
  "experiments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    productNodeId: uuid("product_node_id").references(() => productNodes.id, {
      onDelete: "set null",
    }),
    name: text("name").notNull(),
    hypothesis: text("hypothesis").default("").notNull(),
    status: experimentStatusEnum("status").default("draft").notNull(),
    // Public capability URL: /preview/x/<token> assigns and renders a variant.
    shareToken: text("share_token").unique(),
    // Conversion event the comparison table ranks by (from ANALYTICS_EVENTS).
    goalEvent: text("goal_event").default("cta_click").notNull(),
    winnerVariantId: uuid("winner_variant_id"),
    winnerDeclaredBy: uuid("winner_declared_by").references(() => users.id),
    winnerDeclaredAt: timestamp("winner_declared_at", { withTimezone: true }),
    winnerNote: text("winner_note"),
    // Phase 4 — automated winner detection (opt-in; system declares when
    // significance ≥ 95% and every variant reached minSampleSize).
    autoConclude: boolean("auto_conclude").default(false).notNull(),
    minSampleSize: integer("min_sample_size").default(100).notNull(),
    evaluatedAt: timestamp("evaluated_at", { withTimezone: true }),
    evaluationNote: text("evaluation_note"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    stoppedAt: timestamp("stopped_at", { withTimezone: true }),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    ...timestamps,
  },
  (t) => [index("experiments_org_status_idx").on(t.orgId, t.status)],
);

export const experimentVariants = pgTable(
  "experiment_variants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    experimentId: uuid("experiment_id")
      .notNull()
      .references(() => experiments.id, { onDelete: "cascade" }),
    label: text("label").notNull(), // "A", "B", …
    draftId: uuid("draft_id")
      .notNull()
      .references(() => advertorialDrafts.id, { onDelete: "cascade" }),
    versionId: uuid("version_id")
      .notNull()
      .references(() => draftVersions.id, { onDelete: "cascade" }),
    // Relative traffic weight (integer parts, e.g. 50/50, 70/30).
    weight: integer("weight").default(50).notNull(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("variants_experiment_label_uq").on(t.experimentId, t.label),
    index("variants_experiment_idx").on(t.experimentId),
  ],
);

/**
 * Module 9 — Shopify page deployments. One row per created page: the
 * deployment log, publish gate, and rollback record. There is no code path
 * that publishes without an explicit human action on a row in this table.
 */
export const shopifyPages = pgTable(
  "shopify_pages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    draftId: uuid("draft_id")
      .notNull()
      .references(() => advertorialDrafts.id, { onDelete: "cascade" }),
    versionId: uuid("version_id")
      .notNull()
      .references(() => draftVersions.id, { onDelete: "cascade" }),
    shopifyPageId: text("shopify_page_id"), // Shopify's numeric id as text
    handle: text("handle"),
    title: text("title").notNull(),
    status: shopifyPageStatusEnum("status").default("draft_created").notNull(),
    storeDomain: text("store_domain"),
    // Deployment log entries: {at, action, actor, detail}
    log: jsonb("log")
      .$type<{ at: string; action: string; actor: string; detail?: string }[]>()
      .default([])
      .notNull(),
    error: text("error"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    unpublishedAt: timestamp("unpublished_at", { withTimezone: true }),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    ...timestamps,
  },
  (t) => [
    index("shopify_pages_org_idx").on(t.orgId, t.status),
    index("shopify_pages_draft_idx").on(t.draftId),
  ],
);

/**
 * Module 4D — ad & performance data. Phase 4 ships manual/CSV import tagged
 * by source; Meta/Google/Foreplay API sync plugs into the same table when
 * credentials + API contracts are available (tracked in TASKS.md). Metrics
 * are always entered/imported — never invented by the system.
 */
export const adMetrics = pgTable(
  "ad_metrics",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    productNodeId: uuid("product_node_id").references(() => productNodes.id, {
      onDelete: "set null",
    }),
    draftId: uuid("draft_id").references(() => advertorialDrafts.id, {
      onDelete: "set null",
    }),
    source: adSourceEnum("source").default("manual").notNull(),
    campaign: text("campaign").notNull(),
    adRef: text("ad_ref"), // creative/ad id in the source platform
    dateStart: date("date_start").notNull(),
    dateEnd: date("date_end").notNull(),
    spend: numeric("spend", { precision: 12, scale: 2 }).notNull(),
    impressions: integer("impressions").default(0).notNull(),
    clicks: integer("clicks").default(0).notNull(),
    conversions: integer("conversions").default(0).notNull(),
    revenue: numeric("revenue", { precision: 12, scale: 2 }),
    notes: text("notes"),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    ...timestamps,
  },
  (t) => [
    index("ad_metrics_org_brand_idx").on(t.orgId, t.brandId),
    index("ad_metrics_campaign_idx").on(t.orgId, t.campaign),
  ],
);
