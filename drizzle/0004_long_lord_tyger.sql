CREATE TYPE "public"."ad_source" AS ENUM('meta', 'google', 'manual');--> statement-breakpoint
CREATE TABLE "ad_metrics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"brand_id" uuid NOT NULL,
	"product_node_id" uuid,
	"draft_id" uuid,
	"source" "ad_source" DEFAULT 'manual' NOT NULL,
	"campaign" text NOT NULL,
	"ad_ref" text,
	"date_start" date NOT NULL,
	"date_end" date NOT NULL,
	"spend" numeric(12, 2) NOT NULL,
	"impressions" integer DEFAULT 0 NOT NULL,
	"clicks" integer DEFAULT 0 NOT NULL,
	"conversions" integer DEFAULT 0 NOT NULL,
	"revenue" numeric(12, 2),
	"notes" text,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "competitor_snapshots" ADD COLUMN "similarity_to_previous" integer;--> statement-breakpoint
ALTER TABLE "competitor_snapshots" ADD COLUMN "change_detected" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "competitor_snapshots" ADD COLUMN "change_note" text;--> statement-breakpoint
ALTER TABLE "experiments" ADD COLUMN "auto_conclude" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "experiments" ADD COLUMN "min_sample_size" integer DEFAULT 100 NOT NULL;--> statement-breakpoint
ALTER TABLE "experiments" ADD COLUMN "evaluated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "experiments" ADD COLUMN "evaluation_note" text;--> statement-breakpoint
ALTER TABLE "ad_metrics" ADD CONSTRAINT "ad_metrics_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ad_metrics" ADD CONSTRAINT "ad_metrics_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ad_metrics" ADD CONSTRAINT "ad_metrics_product_node_id_product_nodes_id_fk" FOREIGN KEY ("product_node_id") REFERENCES "public"."product_nodes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ad_metrics" ADD CONSTRAINT "ad_metrics_draft_id_advertorial_drafts_id_fk" FOREIGN KEY ("draft_id") REFERENCES "public"."advertorial_drafts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ad_metrics" ADD CONSTRAINT "ad_metrics_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ad_metrics_org_brand_idx" ON "ad_metrics" USING btree ("org_id","brand_id");--> statement-breakpoint
CREATE INDEX "ad_metrics_campaign_idx" ON "ad_metrics" USING btree ("org_id","campaign");