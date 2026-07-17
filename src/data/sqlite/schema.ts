export const USER_SCHEMA_VERSION = 1;

export const userSchemaSql = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY NOT NULL,
  applied_at_utc TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS word_states (
  word_id TEXT PRIMARY KEY NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('uncertain', 'difficult')),
  updated_at_utc TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_word_states_status ON word_states(status);

CREATE TABLE IF NOT EXISTS genre_progress (
  genre_id TEXT PRIMARY KEY NOT NULL,
  completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
  completed_at_utc TEXT,
  updated_at_utc TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_genre_progress_completed ON genre_progress(completed, completed_at_utc DESC);

CREATE TABLE IF NOT EXISTS daily_study_stats (
  local_date TEXT PRIMARY KEY NOT NULL,
  active_seconds INTEGER NOT NULL DEFAULT 0 CHECK (active_seconds >= 0),
  updated_at_utc TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS study_sessions (
  id TEXT PRIMARY KEY NOT NULL,
  started_at_utc TEXT NOT NULL,
  ended_at_utc TEXT NOT NULL,
  local_date TEXT NOT NULL,
  active_seconds INTEGER NOT NULL CHECK (active_seconds >= 0)
);
CREATE INDEX IF NOT EXISTS idx_study_sessions_local_date ON study_sessions(local_date);

CREATE TABLE IF NOT EXISTS app_preferences (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at_utc TEXT NOT NULL
);
`;

export const contentSchemaSql = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS catalog_meta (
  id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
  active_version INTEGER NOT NULL,
  staging_version INTEGER,
  published_at TEXT NOT NULL,
  min_app_version TEXT
);

CREATE TABLE IF NOT EXISTS genres (
  catalog_version INTEGER NOT NULL,
  id TEXT NOT NULL,
  slug TEXT NOT NULL,
  name_ja TEXT NOT NULL,
  description_ja TEXT NOT NULL,
  image_uri TEXT,
  image_emoji TEXT,
  recommendation_order INTEGER NOT NULL,
  PRIMARY KEY (catalog_version, id)
);
CREATE INDEX IF NOT EXISTS idx_genres_order ON genres(catalog_version, recommendation_order, name_ja, id);

CREATE TABLE IF NOT EXISTS words (
  catalog_version INTEGER NOT NULL,
  id TEXT NOT NULL,
  english TEXT NOT NULL,
  japanese TEXT NOT NULL,
  audio_uri TEXT,
  primary_genre_id TEXT,
  PRIMARY KEY (catalog_version, id)
);

CREATE TABLE IF NOT EXISTS genre_words (
  catalog_version INTEGER NOT NULL,
  genre_id TEXT NOT NULL,
  word_id TEXT NOT NULL,
  sort_order INTEGER NOT NULL,
  PRIMARY KEY (catalog_version, genre_id, word_id)
);
CREATE INDEX IF NOT EXISTS idx_genre_words_genre ON genre_words(catalog_version, genre_id, sort_order, word_id);
CREATE INDEX IF NOT EXISTS idx_genre_words_word ON genre_words(catalog_version, word_id, genre_id);

CREATE TABLE IF NOT EXISTS assets (
  catalog_version INTEGER NOT NULL,
  kind TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  bucket TEXT NOT NULL,
  remote_path TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  local_uri TEXT NOT NULL,
  PRIMARY KEY (catalog_version, kind, owner_id)
);
`;
