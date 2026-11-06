CREATE TABLE "tarot_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"day_key" text NOT NULL,
	"deck" text NOT NULL,
	"count" integer NOT NULL,
	"topic" text NOT NULL,
	"intention" text NOT NULL,
	"reading_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "idx_tarot_daily_user" ON "tarot_sessions" USING btree ("user_id","day_key");