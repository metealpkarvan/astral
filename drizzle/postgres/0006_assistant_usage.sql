CREATE TABLE "assistant_usage" (
	"bucket" text PRIMARY KEY NOT NULL,
	"day" text NOT NULL,
	"count" integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX "assistant_usage_day" ON "assistant_usage" USING btree ("day");