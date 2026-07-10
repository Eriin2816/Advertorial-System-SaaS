CREATE TYPE "public"."experiment_status" AS ENUM('draft', 'running', 'stopped', 'concluded');--> statement-breakpoint
CREATE TYPE "public"."shopify_page_status" AS ENUM('draft_created', 'published', 'unpublished', 'deleted', 'error');--> statement-breakpoint
CREATE TABLE "experiment_variants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"experiment_id" uuid NOT NULL,
	"label" text NOT NULL,
	"draft_id" uuid NOT NULL,
	"version_id" uuid NOT NULL,
	"weight" integer DEFAULT 50 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "experiments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"brand_id" uuid NOT NULL,
	"product_node_id" uuid,
	"name" text NOT NULL,
	"hypothesis" text DEFAULT '' NOT NULL,
	"status" "experiment_status" DEFAULT 'draft' NOT NULL,
	"share_token" text,
	"goal_event" text DEFAULT 'cta_click' NOT NULL,
	"winner_variant_id" uuid,
	"winner_declared_by" uuid,
	"winner_declared_at" timestamp with time zone,
	"winner_note" text,
	"started_at" timestamp with time zone,
	"stopped_at" timestamp with time zone,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "experiments_share_token_unique" UNIQUE("share_token")
);
--> statement-breakpoint
CREATE TABLE "shopify_pages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"brand_id" uuid NOT NULL,
	"draft_id" uuid NOT NULL,
	"version_id" uuid NOT NULL,
	"shopify_page_id" text,
	"handle" text,
	"title" text NOT NULL,
	"status" "shopify_page_status" DEFAULT 'draft_created' NOT NULL,
	"store_domain" text,
	"log" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"error" text,
	"published_at" timestamp with time zone,
	"unpublished_at" timestamp with time zone,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "experiment_variants" ADD CONSTRAINT "experiment_variants_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_variants" ADD CONSTRAINT "experiment_variants_experiment_id_experiments_id_fk" FOREIGN KEY ("experiment_id") REFERENCES "public"."experiments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_variants" ADD CONSTRAINT "experiment_variants_draft_id_advertorial_drafts_id_fk" FOREIGN KEY ("draft_id") REFERENCES "public"."advertorial_drafts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiment_variants" ADD CONSTRAINT "experiment_variants_version_id_draft_versions_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."draft_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiments" ADD CONSTRAINT "experiments_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiments" ADD CONSTRAINT "experiments_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiments" ADD CONSTRAINT "experiments_product_node_id_product_nodes_id_fk" FOREIGN KEY ("product_node_id") REFERENCES "public"."product_nodes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiments" ADD CONSTRAINT "experiments_winner_declared_by_users_id_fk" FOREIGN KEY ("winner_declared_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiments" ADD CONSTRAINT "experiments_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shopify_pages" ADD CONSTRAINT "shopify_pages_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shopify_pages" ADD CONSTRAINT "shopify_pages_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shopify_pages" ADD CONSTRAINT "shopify_pages_draft_id_advertorial_drafts_id_fk" FOREIGN KEY ("draft_id") REFERENCES "public"."advertorial_drafts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shopify_pages" ADD CONSTRAINT "shopify_pages_version_id_draft_versions_id_fk" FOREIGN KEY ("version_id") REFERENCES "public"."draft_versions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shopify_pages" ADD CONSTRAINT "shopify_pages_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "variants_experiment_label_uq" ON "experiment_variants" USING btree ("experiment_id","label");--> statement-breakpoint
CREATE INDEX "variants_experiment_idx" ON "experiment_variants" USING btree ("experiment_id");--> statement-breakpoint
CREATE INDEX "experiments_org_status_idx" ON "experiments" USING btree ("org_id","status");--> statement-breakpoint
CREATE INDEX "shopify_pages_org_idx" ON "shopify_pages" USING btree ("org_id","status");--> statement-breakpoint
CREATE INDEX "shopify_pages_draft_idx" ON "shopify_pages" USING btree ("draft_id");