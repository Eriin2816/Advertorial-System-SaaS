import {
  pgTable,
  uuid,
  text,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { organizations, users } from "./identity";
import {
  trialNotificationTypeEnum,
  fullAccessRequestStatusEnum,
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
 * Trial milestone notification log. The UNIQUE(org, type, channel) constraint
 * is the idempotency guarantee — the scheduler can run any number of times
 * without ever producing a duplicate milestone notification.
 */
export const trialNotifications = pgTable(
  "trial_notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    type: trialNotificationTypeEnum("type").notNull(),
    /** Delivery channel; "in_app" today, "email" when a provider exists. */
    channel: text("channel").default("in_app").notNull(),
    status: text("status").default("sent").notNull(), // sent | failed
    error: text("error"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("trial_notifications_org_type_channel_uq").on(
      t.orgId,
      t.type,
      t.channel,
    ),
    index("trial_notifications_org_idx").on(t.orgId),
  ],
);

/**
 * "Request Full Access" — lightweight sales handoff, NOT billing. Captures the
 * ask; payment is completed outside AdvertsAI and a platform admin activates
 * full access manually afterwards.
 */
export const fullAccessRequests = pgTable(
  "full_access_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    requestedByUserId: uuid("requested_by_user_id")
      .notNull()
      .references(() => users.id),
    contactEmail: text("contact_email").notNull(),
    note: text("note"),
    status: fullAccessRequestStatusEnum("status")
      .default("requested")
      .notNull(),
    ...timestamps,
  },
  (t) => [
    index("full_access_requests_org_idx").on(t.orgId),
    index("full_access_requests_status_idx").on(t.status),
  ],
);
