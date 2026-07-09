import {
  pgTable,
  uuid,
  text,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { organizations, users } from "./identity";
import {
  entityStatusEnum,
  claimTypeEnum,
  claimCategoryEnum,
  riskLevelEnum,
} from "./enums";
import type {
  Persona,
  CompetitorRef,
  Objection,
  ProofPoint,
  Angle,
  Offer,
  ProductData,
} from "@/shared/types";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
};

export const brands = pgTable(
  "brands",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    website: text("website"),
    shopifyStoreUrl: text("shopify_store_url"),
    brandVoice: text("brand_voice").default("").notNull(),
    complianceRules: text("compliance_rules").default("").notNull(),
    targetPersonas: jsonb("target_personas")
      .$type<Persona[]>()
      .default([])
      .notNull(),
    competitorList: jsonb("competitor_list")
      .$type<CompetitorRef[]>()
      .default([])
      .notNull(),
    adAccountRefs: jsonb("ad_account_refs")
      .$type<Record<string, string>>()
      .default({})
      .notNull(),
    analyticsConfig: jsonb("analytics_config")
      .$type<Record<string, string>>()
      .default({})
      .notNull(),
    status: entityStatusEnum("status").default("active").notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("brands_org_slug_uq").on(t.orgId, t.slug),
    index("brands_org_idx").on(t.orgId),
  ],
);

export const productNodes = pgTable(
  "product_nodes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description").default("").notNull(),
    productData: jsonb("product_data")
      .$type<ProductData>()
      .default({})
      .notNull(),
    personas: jsonb("personas").$type<Persona[]>().default([]).notNull(),
    objections: jsonb("objections").$type<Objection[]>().default([]).notNull(),
    proofPoints: jsonb("proof_points")
      .$type<ProofPoint[]>()
      .default([])
      .notNull(),
    angles: jsonb("angles").$type<Angle[]>().default([]).notNull(),
    offers: jsonb("offers").$type<Offer[]>().default([]).notNull(),
    winningHooks: jsonb("winning_hooks")
      .$type<string[]>()
      .default([])
      .notNull(),
    winningCtas: jsonb("winning_ctas").$type<string[]>().default([]).notNull(),
    researchNotes: text("research_notes").default("").notNull(),
    status: entityStatusEnum("status").default("active").notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("product_nodes_brand_slug_uq").on(t.brandId, t.slug),
    index("product_nodes_org_idx").on(t.orgId),
    index("product_nodes_brand_idx").on(t.brandId),
  ],
);

export const claims = pgTable(
  "claims",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "cascade" }),
    productNodeId: uuid("product_node_id").references(() => productNodes.id, {
      onDelete: "cascade",
    }),
    type: claimTypeEnum("type").notNull(),
    text: text("text").notNull(),
    category: claimCategoryEnum("category").default("general").notNull(),
    riskLevel: riskLevelEnum("risk_level").default("low").notNull(),
    substantiation: text("substantiation"),
    notes: text("notes"),
    status: entityStatusEnum("status").default("active").notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    ...timestamps,
  },
  (t) => [
    index("claims_brand_type_idx").on(t.brandId, t.type, t.status),
    index("claims_org_idx").on(t.orgId),
  ],
);
