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
import {
  memberRoleEnum,
  invitationStatusEnum,
  orgAccessStatusEnum,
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

export const organizations = pgTable(
  "organizations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    settings: jsonb("settings")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    /* ── 14-day trial / access model (one trial per org — lives on the row).
       UTC timestamps are the authoritative access source; clients never
       decide access. Payment happens OUTSIDE the app; a platform admin flips
       access_status to full_access after external payment. ─────────────── */
    accessStatus: orgAccessStatusEnum("access_status")
      .default("trial")
      .notNull(),
    trialStartedAt: timestamp("trial_started_at", { withTimezone: true }),
    trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
    trialExtendedAt: timestamp("trial_extended_at", { withTimezone: true }),
    trialExtendedByUserId: uuid("trial_extended_by_user_id"),
    trialExtensionReason: text("trial_extension_reason"),
    fullAccessActivatedAt: timestamp("full_access_activated_at", {
      withTimezone: true,
    }),
    fullAccessActivatedByUserId: uuid("full_access_activated_by_user_id"),
    /** Safe external invoice/payment reference — never card data. */
    paymentReference: text("payment_reference"),
    accessNote: text("access_note"),
    suspendedAt: timestamp("suspended_at", { withTimezone: true }),
    suspendedByUserId: uuid("suspended_by_user_id"),
    suspensionReason: text("suspension_reason"),
    ...timestamps,
  },
  (t) => [index("organizations_access_idx").on(t.accessStatus, t.trialEndsAt)],
);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash"),
  // Bumped on role/permission change to invalidate stale JWTs.
  tokenVersion: integer("token_version").default(0).notNull(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  ...timestamps,
});

export const memberships = pgTable(
  "memberships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: memberRoleEnum("role").notNull(),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("memberships_org_user_uq").on(t.orgId, t.userId),
    index("memberships_user_idx").on(t.userId),
  ],
);

export const invitations = pgTable(
  "invitations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: memberRoleEnum("role").notNull(),
    // sha256 of the one-time token; the raw token exists only in the invite link.
    tokenHash: text("token_hash").notNull().unique(),
    status: invitationStatusEnum("status").default("pending").notNull(),
    invitedBy: uuid("invited_by")
      .notNull()
      .references(() => users.id),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("invitations_org_idx").on(t.orgId)],
);
