DROP INDEX "idx_tarot_daily_user";--> statement-breakpoint
-- Older global-quota sessions may point to a legacy reading of another size.
-- Preserve the actual completed spread when assigning its daily allowance.
UPDATE "tarot_sessions" AS s SET "count"=jsonb_array_length(r.data::jsonb->'draws')
FROM "readings" AS r WHERE s.reading_id=r.id AND s.user_id=r.user_id
AND jsonb_array_length(r.data::jsonb->'draws') IN (1,3);--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "idx_tarot_daily_spread" ON "tarot_sessions" USING btree ("user_id","day_key","count");