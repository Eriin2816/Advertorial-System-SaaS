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
import { brands, productNodes } from "./brands";
import { advertorialDrafts } from "./drafts";
import {
  actorTypeEnum,
  integrationProviderEnum,
  integrationStatusEnum,
} from "./enums";
import type { UtmParams } from "@/shared/types";

/**
 * Append-only. There are intentionally no update/delete code paths for this
 * table and no updated_at column.
 */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    actorType: actorTypeEnum("actor_type").notNull(),
    actorUserId: uuid("actor_user_id").references(() => users.id),
    actorLabel: text("actor_label").notNull(),
    // dot-namespaced, e.g. "draft.approved", "member.role_changed"
    action: text("action").notNull(),
    entityType: text("entity_type"),
    entityId: uuid("entity_id"),
    metadata: jsonb("metadata")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("audit_logs_org_created_idx").on(t.orgId, t.createdAt),
    index("audit_logs_action_idx").on(t.orgId, t.action),
  ],
);

export const integrationSettings = pgTable(
  "integration_settings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    provider: integrationProviderEnum("provider").notNull(),
    // Non-secret configuration only (channel ids, store domain, flags).
    config: jsonb("config")
      .$type<Record<string, string>>()
      .default({})
      .notNull(),
    // AES-256-GCM envelope: base64(iv):base64(tag):base64(ciphertext)
    encryptedCredentials: text("encrypted_credentials"),
    credentialsHint: text("credentials_hint"),
    status: integrationStatusEnum("status").default("unconfigured").notNull(),
    lastVerifiedAt: timestamp("last_verified_at", { withTimezone: true }),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [uniqueIndex("integration_org_provider_uq").on(t.orgId, t.provider)],
);

export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id").references(() => brands.id, {
      onDelete: "set null",
    }),
    productNodeId: uuid("product_node_id").references(() => productNodes.id, {
      onDelete: "set null",
    }),
    draftId: uuid("draft_id").references(() => advertorialDrafts.id, {
      onDelete: "set null",
    }),
    eventName: text("event_name").notNull(),
    sessionId: text("session_id").notNull(),
    visitorId: text("visitor_id").notNull(),
    url: text("url"),
    referrer: text("referrer"),
    utm: jsonb("utm").$type<UtmParams>(),
    variantId: uuid("variant_id"), // FK to experiment_variants in Phase 3
    properties: jsonb("properties")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("analytics_org_event_created_idx").on(
      t.orgId,
      t.eventName,
      t.createdAt,
    ),
  ],
);
