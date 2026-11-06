CREATE TABLE `article_bookmarks` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`article_id` text NOT NULL,
	`pair_key` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `article_bookmarks_pair_key_unique` ON `article_bookmarks` (`pair_key`);--> statement-breakpoint
CREATE INDEX `idx_article_bookmarks_user` ON `article_bookmarks` (`user_id`);--> statement-breakpoint
CREATE TABLE `article_comments` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`article_id` text NOT NULL,
	`body` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_article_comments_article` ON `article_comments` (`article_id`);--> statement-breakpoint
CREATE TABLE `article_likes` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`article_id` text NOT NULL,
	`pair_key` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `article_likes_pair_key_unique` ON `article_likes` (`pair_key`);--> statement-breakpoint
CREATE INDEX `idx_article_likes_article` ON `article_likes` (`article_id`);--> statement-breakpoint
CREATE TABLE `creator_follows` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`expert_id` text NOT NULL,
	`pair_key` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `creator_follows_pair_key_unique` ON `creator_follows` (`pair_key`);--> statement-breakpoint
CREATE INDEX `idx_creator_follows_user` ON `creator_follows` (`user_id`);--> statement-breakpoint
CREATE TABLE `friendships` (
	`id` text PRIMARY KEY NOT NULL,
	`requester_id` text NOT NULL,
	`addressee_id` text NOT NULL,
	`pair_key` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `friendships_pair_key_unique` ON `friendships` (`pair_key`);--> statement-breakpoint
CREATE INDEX `idx_friendships_requester` ON `friendships` (`requester_id`);--> statement-breakpoint
CREATE INDEX `idx_friendships_addressee` ON `friendships` (`addressee_id`);--> statement-breakpoint
CREATE TABLE `social_profiles` (
	`user_id` text PRIMARY KEY NOT NULL,
	`handle` text NOT NULL,
	`display_name` text NOT NULL,
	`bio` text DEFAULT '' NOT NULL,
	`discoverable` integer DEFAULT 0 NOT NULL,
	`share_chart` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `social_profiles_handle_unique` ON `social_profiles` (`handle`);