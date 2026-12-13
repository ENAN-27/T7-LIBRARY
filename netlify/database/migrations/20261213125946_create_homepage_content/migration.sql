CREATE TYPE "homepage_entry_kind" AS ENUM('notice', 'offer', 'faq');--> statement-breakpoint
CREATE TABLE "homepage_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"kind" "homepage_entry_kind" NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"link" text DEFAULT '' NOT NULL,
	"book_id" text DEFAULT '' NOT NULL,
	"display_date" date,
	"display_order" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"on_homepage" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "homepage_settings" (
	"id" integer PRIMARY KEY DEFAULT 1,
	"announcement_text" text DEFAULT '' NOT NULL,
	"announcement_link" text DEFAULT '' NOT NULL,
	"announcement_enabled" boolean,
	"whatsapp" text DEFAULT '' NOT NULL,
	"facebook" text DEFAULT '' NOT NULL,
	"featured_book_ids" text[],
	CONSTRAINT "homepage_settings_singleton" CHECK ("id" = 1)
);
