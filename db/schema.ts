import { boolean,timestamp,pgTable,text,index,integer,uniqueIndex } from 'drizzle-orm/pg-core';
export const manualPeople=pgTable('manual_people',{id:text('id').primaryKey(),userId:text('user_id').notNull(),data:text('data').notNull(),createdAt:text('created_at').notNull(),updatedAt:text('updated_at').notNull()},t=>[index('idx_manual_people_user').on(t.userId)]);
export const profiles=pgTable('profiles',{userId:text('user_id').primaryKey(),email:text('email').notNull(),name:text('name').notNull(),data:text('data').notNull(),updatedAt:text('updated_at').notNull()});
export const applications=pgTable('applications',{id:text('id').primaryKey(),userId:text('user_id').notNull().unique(),displayName:text('display_name').notNull(),specialty:text('specialty').notNull(),bio:text('bio').notNull(),experience:text('experience').notNull(),status:text('status').notNull().default('pending'),reason:text('reason'),createdAt:text('created_at').notNull(),reviewedAt:text('reviewed_at')},t=>[index('idx_applications_status').on(t.status)]);
export const articles=pgTable('articles',{id:text('id').primaryKey(),userId:text('user_id').notNull(),title:text('title').notNull(),body:text('body').notNull(),category:text('category').notNull(),sign:integer('sign'),period:text('period').notNull(),createdAt:text('created_at').notNull()},t=>[index('idx_articles_user_id').on(t.userId),index('idx_articles_created_at').on(t.createdAt)]);
export const readings=pgTable('readings',{id:text('id').primaryKey(),userId:text('user_id').notNull(),data:text('data').notNull(),createdAt:text('created_at').notNull()},t=>[index('idx_readings_user_id').on(t.userId)]);
export const socialProfiles=pgTable('social_profiles',{userId:text('user_id').primaryKey(),handle:text('handle').notNull().unique(),displayName:text('display_name').notNull(),bio:text('bio').notNull().default(''),discoverable:integer('discoverable').notNull().default(0),shareChart:integer('share_chart').notNull().default(0),updatedAt:text('updated_at').notNull()});
export const friendships=pgTable('friendships',{id:text('id').primaryKey(),requesterId:text('requester_id').notNull(),addresseeId:text('addressee_id').notNull(),pairKey:text('pair_key').notNull().unique(),status:text('status').notNull().default('pending'),createdAt:text('created_at').notNull(),updatedAt:text('updated_at').notNull()},t=>[index('idx_friendships_requester').on(t.requesterId),index('idx_friendships_addressee').on(t.addresseeId)]);
export const articleLikes=pgTable('article_likes',{id:text('id').primaryKey(),userId:text('user_id').notNull(),articleId:text('article_id').notNull(),pairKey:text('pair_key').notNull().unique()},t=>[index('idx_article_likes_article').on(t.articleId)]);
export const articleBookmarks=pgTable('article_bookmarks',{id:text('id').primaryKey(),userId:text('user_id').notNull(),articleId:text('article_id').notNull(),pairKey:text('pair_key').notNull().unique(),createdAt:text('created_at').notNull()},t=>[index('idx_article_bookmarks_user').on(t.userId)]);
export const creatorFollows=pgTable('creator_follows',{id:text('id').primaryKey(),userId:text('user_id').notNull(),expertId:text('expert_id').notNull(),pairKey:text('pair_key').notNull().unique()},t=>[index('idx_creator_follows_user').on(t.userId)]);
export const articleComments=pgTable('article_comments',{id:text('id').primaryKey(),userId:text('user_id').notNull(),articleId:text('article_id').notNull(),body:text('body').notNull(),createdAt:text('created_at').notNull()},t=>[index('idx_article_comments_article').on(t.articleId)]);

export const authBrowserSessions=pgTable('auth_browser_sessions',{tokenHash:text('token_hash').primaryKey(),userId:text('user_id').notNull(),sessionId:text('session_id').notNull(),createdAt:text('created_at').notNull(),expiresAt:text('expires_at').notNull()},t=>[index('idx_auth_browser_expiry').on(t.expiresAt)]);
export const authLoginAttempts=pgTable('auth_login_attempts',{tokenHash:text('token_hash').primaryKey(),startedAt:text('started_at').notNull(),previousSessionId:text('previous_session_id'),expiresAt:text('expires_at').notNull()},t=>[index('idx_auth_attempt_expiry').on(t.expiresAt)]);

export const tarotSessions=pgTable('tarot_sessions',{id:text('id').primaryKey(),userId:text('user_id').notNull(),dayKey:text('day_key').notNull(),deck:text('deck').notNull(),count:integer('count').notNull(),topic:text('topic').notNull(),intention:text('intention').notNull(),readingId:text('reading_id'),createdAt:text('created_at').notNull()},t=>[uniqueIndex('idx_tarot_daily_spread').on(t.userId,t.dayKey,t.count)]);
export const letterSubscriptions = pgTable('letter_subscriptions',{
  userId:text('user_id').primaryKey().references(()=>profiles.userId,{onDelete:'cascade'}),
  frequency:text('frequency').notNull(),
  lastPeriod:text('last_period'),
  email:text('email').notNull(),
});

export const assistantUsage = pgTable('assistant_usage', {
  bucket: text('bucket').primaryKey(),
  day: text('day').notNull(),
  count: integer('count').notNull(),
}, t => [index('assistant_usage_day').on(t.day)]);

// A single replaceable timestamp per social profile, never a history of visits.
export const friendPresence=pgTable('friend_presence',{
 userId:text('user_id').primaryKey().references(()=>socialProfiles.userId,{onDelete:'cascade'}),
 visible:boolean('visible').notNull().default(true),
 lastSeenAt:timestamp('last_seen_at',{withTimezone:true}),
});
