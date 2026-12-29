CREATE TABLE "friend_presence" (
	"user_id" text PRIMARY KEY NOT NULL,
	"visible" boolean DEFAULT true NOT NULL,
	"last_seen_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "friend_presence" ADD CONSTRAINT "friend_presence_user_id_social_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."social_profiles"("user_id") ON DELETE cascade ON UPDATE no action;