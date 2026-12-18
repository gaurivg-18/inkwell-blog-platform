-- Inkwell database schema
-- Safe to run more than once. Existing tables and data are not changed.

BEGIN;

-- Users: one row per account.
-- email and username are stored normalized (trimmed, lowercase).
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL,
  email         VARCHAR(255) NOT NULL,
  password_hash TEXT         NOT NULL,
  bio           TEXT         NOT NULL DEFAULT '',
  avatar_url    TEXT,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  CONSTRAINT users_username_not_blank CHECK (length(btrim(username)) > 0),
  CONSTRAINT users_email_not_blank    CHECK (length(btrim(email)) > 0),
  CONSTRAINT users_username_normalized CHECK (username = lower(btrim(username))),
  CONSTRAINT users_email_normalized    CHECK (email = lower(btrim(email))),
  CONSTRAINT users_username_unique UNIQUE (username),
  CONSTRAINT users_email_unique    UNIQUE (email)
);

-- Posts: one row per blog post. Each post belongs to one user.
CREATE TABLE IF NOT EXISTS posts (
  id         SERIAL PRIMARY KEY,
  author_id  INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      VARCHAR(200) NOT NULL,
  content    TEXT         NOT NULL,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  CONSTRAINT posts_title_not_blank   CHECK (length(btrim(title)) > 0),
  CONSTRAINT posts_content_not_blank CHECK (length(btrim(content)) > 0)
);

-- Comments: one row per comment. Each comment belongs to one post and one user.
CREATE TABLE IF NOT EXISTS comments (
  id         SERIAL PRIMARY KEY,
  post_id    INTEGER     NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  author_id  INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content    TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT comments_content_not_blank CHECK (length(btrim(content)) > 0)
);

-- Indexes for lookups by owner and by post.
CREATE INDEX IF NOT EXISTS idx_posts_author_id    ON posts (author_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at   ON posts (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_post_id   ON comments (post_id);
CREATE INDEX IF NOT EXISTS idx_comments_author_id ON comments (author_id);

COMMIT;
