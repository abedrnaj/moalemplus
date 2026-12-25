-- Cloudflare D1 (SQLite) schema for Mo3llim Plus (معلم بلس)
-- Execute with:
--   npx wrangler d1 execute mo3llim-plus-db --remote --file=./schema.sql

CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL DEFAULT 'معلم مبدع',
  specialization TEXT NOT NULL DEFAULT 'تكنولوجيا المعلومات والذكاء الاصطناعي',
  avatar_url TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'teacher',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lesson_plans (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL,
  title TEXT NOT NULL,
  subject TEXT DEFAULT '',
  grade TEXT DEFAULT '',
  model TEXT DEFAULT '',
  content_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_lesson_plans_author_created
  ON lesson_plans (author_id, created_at DESC);

CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL DEFAULT 'معلم مبدع',
  author_avatar TEXT DEFAULT '',
  content TEXT NOT NULL,
  likes INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_posts_created
  ON posts (created_at DESC);
