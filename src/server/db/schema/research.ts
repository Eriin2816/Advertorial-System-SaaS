import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { organizations, users } from "./identity";
import { brands, productNodes } from "./brands";
import {
  trainingItemTypeEnum,
  trainingSourceEnum,
  trainingStatusEnum,
  snapshotStatusEnum,
  jobStatusEnum,
} from "./enums";
import type { CompetitorAnalysis } from "@/shared/schemas/competitor";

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
 * Module 5 — reusable advertorial intelligence. Approved items feed the
 * generation prompt as internal winning examples. Performance scores are
 * human-entered only (never invented by the system).
 */
export const trainingItems = pgTable(
  "training_items",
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
    type: trainingItemTypeEnum("type").notNull(),
    content: text("content").notNull(),
    // Extra structure per type (e.g. flow_template: {sections: [...]})
    context: jsonb("context")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    source: trainingSourceEnum("source").default("manual").notNull(),
    sourceRef: text("source_ref"), // url / competitor_snapshot id / page ref
    performanceScore: integer("performance_score"), // 0–100, human-entered
    performanceNote: text("performance_note"),
    complianceNotes: text("compliance_notes"),
    status: trainingStatusEnum("status").default("candidate").notNull(),
    feedback: text("feedback"),
    version: integer("version").default(1).notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    ...timestamps,
  },
  (t) => [
    index("training_org_type_status_idx").on(t.orgId, t.type, t.status),
    index("training_brand_idx").on(t.brandId),
  ],
);

/** Module 4C — competitor landing page captures + Claude analysis. */
export const competitorSnapshots = pgTable(
  "competitor_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    competitorName: text("competitor_name").notNull(),
    url: text("url").notNull(),
    status: snapshotStatusEnum("status").default("pending").notNull(),
    pageTitle: text("page_title"),
    extractedText: text("extracted_text"), // size-capped at ingestion
    analysis: jsonb("analysis").$type<CompetitorAnalysis | null>(),
    error: text("error"),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }),
    analyzedAt: timestamp("analyzed_at", { withTimezone: true }),
    // Phase 4 monitoring: similarity (0–100) vs the previous snapshot of the
    // same URL; changeDetected flags a meaningful content shift.
    similarityToPrevious: integer("similarity_to_previous"),
    changeDetected: boolean("change_detected").default(false).notNull(),
    changeNote: text("change_note"),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    ...timestamps,
  },
  (t) => [
    index("snapshots_org_idx").on(t.orgId),
    index("snapshots_brand_idx").on(t.brandId, t.status),
  ],
);

/**
 * Queue-shaped job record (ARCHITECTURE §2.8): persistence, retries, and
 * observability now; a dedicated worker process can claim the same table later.
 */
export const jobs = pgTable(
  "jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // shopify_sync | competitor_fetch | competitor_analyze
    payload: jsonb("payload")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    status: jobStatusEnum("status").default("queued").notNull(),
    attempts: integer("attempts").default(0).notNull(),
    maxAttempts: integer("max_attempts").default(3).notNull(),
    runAfter: timestamp("run_after", { withTimezone: true })
      .defaultNow()
      .notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    error: text("error"),
    result: jsonb("result").$type<Record<string, unknown>>(),
    createdBy: uuid("created_by").references(() => users.id),
    ...timestamps,
  },
  (t) => [index("jobs_status_idx").on(t.status, t.runAfter)],
);

/** Shopify product cache (Module 4A) — refreshed by shopify_sync jobs. */
export const shopifyProducts = pgTable(
  "shopify_products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    shopifyId: text("shopify_id").notNull(),
    title: text("title").notNull(),
    handle: text("handle").notNull(),
    productStatus: text("product_status"),
    productType: text("product_type"),
    vendor: text("vendor"),
    priceMin: text("price_min"),
    priceMax: text("price_max"),
    // Curated subset of the API payload: description, images, variant summary.
    data: jsonb("data").$type<Record<string, unknown>>().default({}).notNull(),
    syncedAt: timestamp("synced_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("shopify_products_brand_sid_uq").on(t.brandId, t.shopifyId),
    index("shopify_products_org_idx").on(t.orgId),
  ],
);
