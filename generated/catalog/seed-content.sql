
PRAGMA journal_mode = DELETE;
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

begin;
insert into catalog_meta (id, active_version, staging_version, published_at, min_app_version) values (1, 1, null, '2026-07-16T00:00:00.000Z', null);
insert into genres (catalog_version, id, slug, name_ja, description_ja, image_uri, image_emoji, recommendation_order) values (1, 'genre-stars', 'stars', '星座', '星や星座の名前を学ぶ', null, '🌌', 1);
insert into genres (catalog_version, id, slug, name_ja, description_ja, image_uri, image_emoji, recommendation_order) values (1, 'genre-buildings', 'buildings', '建物', '家や施設など建物の単語', null, '🏢', 2);
insert into genres (catalog_version, id, slug, name_ja, description_ja, image_uri, image_emoji, recommendation_order) values (1, 'genre-organs', 'organs', '臓器', '体のしくみを表す単語', null, '🫀', 3);
insert into genres (catalog_version, id, slug, name_ja, description_ja, image_uri, image_emoji, recommendation_order) values (1, 'genre-insects', 'insects', '虫', '身近な虫の名前を学ぶ', null, '🪲', 4);
insert into genres (catalog_version, id, slug, name_ja, description_ja, image_uri, image_emoji, recommendation_order) values (1, 'genre-weather', 'weather', '天気', '天候・気象の英単語', null, '🌤️', 5);
insert into genres (catalog_version, id, slug, name_ja, description_ja, image_uri, image_emoji, recommendation_order) values (1, 'genre-emotions', 'emotions', '感情', '気持ちや感情を表す単語', null, '😊', 6);
insert into genres (catalog_version, id, slug, name_ja, description_ja, image_uri, image_emoji, recommendation_order) values (1, 'genre-medical', 'medical', '病院・診療科', '医療や診療科の英単語', null, '🏥', 7);
insert into genres (catalog_version, id, slug, name_ja, description_ja, image_uri, image_emoji, recommendation_order) values (1, 'genre-cooking', 'cooking', '料理', '食べ物や料理の英単語', null, '🍝', 8);
insert into genres (catalog_version, id, slug, name_ja, description_ja, image_uri, image_emoji, recommendation_order) values (1, 'genre-tools', 'tools', '道具', '日用品・道具の英単語', null, '🔧', 9);
insert into genres (catalog_version, id, slug, name_ja, description_ja, image_uri, image_emoji, recommendation_order) values (1, 'genre-vehicles', 'vehicles', '乗り物', '乗り物・交通の英単語', null, '🚙', 10);
insert into genres (catalog_version, id, slug, name_ja, description_ja, image_uri, image_emoji, recommendation_order) values (1, 'genre-plants', 'plants', '植物・花', '植物や花の英単語', null, '🌳', 11);
insert into genres (catalog_version, id, slug, name_ja, description_ja, image_uri, image_emoji, recommendation_order) values (1, 'genre-appliances', 'appliances', '家電・機器', '家電や機器の英単語', null, '💻', 12);
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-orion', 'Orion', 'オリオン座', null, 'genre-stars');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-andromeda', 'Andromeda', 'アンドロメダ座', null, 'genre-stars');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-scorpio', 'Scorpius', 'さそり座', null, 'genre-stars');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-apartment', 'apartment building', '集合住宅', null, 'genre-buildings');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-warehouse', 'warehouse', '倉庫', null, 'genre-buildings');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-liver', 'liver', '肝臓', null, 'genre-organs');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-kidney', 'kidney', '腎臓', null, 'genre-organs');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-beetle', 'beetle', '甲虫', null, 'genre-insects');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-dragonfly', 'dragonfly', 'トンボ', null, 'genre-insects');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-drizzle', 'drizzle', '霧雨', null, 'genre-weather');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-humidity', 'humidity', '湿度', null, 'genre-weather');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-relief', 'relief', '安堵', null, 'genre-emotions');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-frustration', 'frustration', 'いらだち', null, 'genre-emotions');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-reception', 'reception desk', '受付', null, 'genre-medical');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-maternity', 'maternity clinic', '産婦人科クリニック', null, 'genre-medical');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-dermatology', 'dermatology clinic', '皮膚科クリニック', null, 'genre-medical');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-pharmacy', 'pharmacy', '薬局', null, 'genre-medical');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-pediatrics', 'pediatrics', '小児科', null, 'genre-medical');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-radiology', 'radiology', '放射線科', null, 'genre-medical');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-waiting-room', 'waiting room', '待合室', null, 'genre-medical');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-outpatient', 'outpatient department', '外来', null, 'genre-medical');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-emergency', 'emergency room', '救急外来', null, 'genre-medical');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-risotto', 'risotto', 'リゾット', null, 'genre-cooking');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-bouillabaisse', 'bouillabaisse', 'ブイヤベース', null, 'genre-cooking');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-wrench', 'adjustable wrench', 'モンキーレンチ', null, 'genre-tools');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-sedan', 'sedan', 'セダン', null, 'genre-vehicles');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-tulip', 'tulip', 'チューリップ', null, 'genre-plants');
insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (1, 'word-humidifier', 'humidifier', '加湿器', null, 'genre-appliances');
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-stars', 'word-orion', 1);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-stars', 'word-andromeda', 2);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-stars', 'word-scorpio', 3);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-buildings', 'word-apartment', 1);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-buildings', 'word-warehouse', 2);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-organs', 'word-liver', 1);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-organs', 'word-kidney', 2);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-insects', 'word-beetle', 1);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-insects', 'word-dragonfly', 2);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-weather', 'word-drizzle', 1);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-weather', 'word-humidity', 2);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-emotions', 'word-relief', 1);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-emotions', 'word-frustration', 2);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-medical', 'word-reception', 1);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-medical', 'word-maternity', 2);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-medical', 'word-dermatology', 3);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-medical', 'word-pharmacy', 4);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-medical', 'word-pediatrics', 5);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-medical', 'word-radiology', 6);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-medical', 'word-waiting-room', 7);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-medical', 'word-outpatient', 8);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-medical', 'word-emergency', 9);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-cooking', 'word-risotto', 1);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-cooking', 'word-bouillabaisse', 2);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-tools', 'word-wrench', 1);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-vehicles', 'word-sedan', 1);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-plants', 'word-tulip', 1);
insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (1, 'genre-appliances', 'word-humidifier', 1);
commit;
