CREATE TABLE "letter_subscriptions" (
	"user_id" text PRIMARY KEY NOT NULL,
	"frequency" text NOT NULL,
	"last_period" text,
	"email" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "letter_subscriptions" ADD CONSTRAINT "letter_subscriptions_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;