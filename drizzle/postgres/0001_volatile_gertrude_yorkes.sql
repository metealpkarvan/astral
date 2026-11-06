CREATE TABLE "auth_browser_sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"session_id" text NOT NULL,
	"created_at" text NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth_login_attempts" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"started_at" text NOT NULL,
	"previous_session_id" text,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE INDEX "idx_auth_browser_expiry" ON "auth_browser_sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "idx_auth_attempt_expiry" ON "auth_login_attempts" USING btree ("expires_at");