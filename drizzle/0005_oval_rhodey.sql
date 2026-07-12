CREATE TYPE "public"."full_access_request_status" AS ENUM('requested', 'contacted', 'payment_pending', 'completed', 'declined');--> statement-breakpoint
CREATE TYPE "public"."org_access_status" AS ENUM('trial', 'full_access', 'suspended');--> statement-breakpoint
CREATE TYPE "public"."trial_notification_type" AS ENUM('trial_started', 'trial_7_days', 'trial_3_days', 'trial_1_day', 'trial_expired', 'full_access_activated');--> statement-breakpoint
CREATE TABLE "full_access_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"requested_by_user_id" uuid NOT NULL,
	"contact_email" text NOT NULL,
	"note" text,
	"status" "full_access_request_status" DEFAULT 'requested' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trial_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"type" "trial_notification_type" NOT NULL,
	"channel" text DEFAULT 'in_app' NOT NULL,
	"status" text DEFAULT 'sent' NOT NULL,
	"error" text,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "access_status" "org_access_status" DEFAULT 'trial' NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "trial_started_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "trial_ends_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "trial_extended_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "trial_extended_by_user_id" uuid;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "trial_extension_reason" text;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "full_access_activated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "full_access_activated_by_user_id" uuid;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "payment_reference" text;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "access_note" text;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "suspended_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "suspended_by_user_id" uuid;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "suspension_reason" text;--> statement-breakpoint
ALTER TABLE "full_access_requests" ADD CONSTRAINT "full_access_requests_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "full_access_requests" ADD CONSTRAINT "full_access_requests_requested_by_user_id_users_id_fk" FOREIGN KEY ("requested_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trial_notifications" ADD CONSTRAINT "trial_notifications_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "full_access_requests_org_idx" ON "full_access_requests" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "full_access_requests_status_idx" ON "full_access_requests" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "trial_notifications_org_type_channel_uq" ON "trial_notifications" USING btree ("org_id","type","channel");--> statement-breakpoint
CREATE INDEX "trial_notifications_org_idx" ON "trial_notifications" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "organizations_access_idx" ON "organizations" USING btree ("access_status","trial_ends_at");--> statement-breakpoint
-- Backfill: organizations created before the trial system get a 14-day trial
-- window anchored at their creation date. Non-destructive; a platform admin
-- can activate full access afterwards. (New orgs get dates set in code.)
UPDATE "organizations"
SET "trial_started_at" = "created_at",
    "trial_ends_at" = "created_at" + interval '14 days'
WHERE "trial_started_at" IS NULL;