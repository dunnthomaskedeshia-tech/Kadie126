CREATE TABLE "calendar_events" (
	"id" serial PRIMARY KEY,
	"on_date" date NOT NULL,
	"title" text NOT NULL,
	"kind" text NOT NULL,
	"at_time" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "items" (
	"id" serial PRIMARY KEY,
	"name" text NOT NULL,
	"brand" text NOT NULL,
	"category" text NOT NULL,
	"colour" text NOT NULL,
	"colour_family" text NOT NULL,
	"season" text NOT NULL,
	"fabric" text NOT NULL,
	"formality" integer DEFAULT 3 NOT NULL,
	"warmth" integer DEFAULT 2 NOT NULL,
	"rain_ok" boolean DEFAULT true NOT NULL,
	"tags" jsonb DEFAULT '[]' NOT NULL,
	"pairs_with" jsonb DEFAULT '[]' NOT NULL,
	"status" text DEFAULT 'live' NOT NULL,
	"removal_reason" text,
	"removed_at" timestamp,
	"resale_value" text,
	"times_worn" integer DEFAULT 0 NOT NULL,
	"last_worn" date,
	"detected_confidence" integer,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "looks" (
	"id" serial PRIMARY KEY,
	"title" text NOT NULL,
	"occasion" text NOT NULL,
	"reason" text DEFAULT '' NOT NULL,
	"palette" jsonb DEFAULT '[]' NOT NULL,
	"item_ids" jsonb DEFAULT '[]' NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "meta" (
	"key" text PRIMARY KEY,
	"value" text DEFAULT '' NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "profile" (
	"id" serial PRIMARY KEY,
	"name" text NOT NULL,
	"age" integer NOT NULL,
	"height" text NOT NULL,
	"top_size" text NOT NULL,
	"bottom_size" text NOT NULL,
	"shoe_size" text NOT NULL,
	"dress_code" text NOT NULL,
	"fit_notes" text DEFAULT '' NOT NULL,
	"style_words" jsonb DEFAULT '[]' NOT NULL,
	"colours_love" jsonb DEFAULT '[]' NOT NULL,
	"colours_skip" jsonb DEFAULT '[]' NOT NULL,
	"heat_tolerance" text DEFAULT 'Runs warm' NOT NULL,
	"repeat_window" integer DEFAULT 5 NOT NULL,
	"home_city" text DEFAULT 'Singapore' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wear_log" (
	"id" serial PRIMARY KEY,
	"worn_on" date NOT NULL,
	"title" text NOT NULL,
	"occasion" text NOT NULL,
	"item_ids" jsonb DEFAULT '[]' NOT NULL,
	"look_id" integer,
	"rating" text,
	"created_at" timestamp DEFAULT now()
);
