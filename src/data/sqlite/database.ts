import { Directory, File, Paths } from 'expo-file-system';
import * as SQLite from 'expo-sqlite';

import { fixtureCatalog } from '@/data/fixture/catalog';
import { contentSchemaSql, USER_SCHEMA_VERSION, userSchemaSql } from '@/data/sqlite/schema';

export type DatabaseContext = {
  db: SQLite.SQLiteDatabase;
  userDirectory: Directory;
  contentDirectory: Directory;
  assetDirectory: Directory;
};

let databasePromise: Promise<DatabaseContext> | null = null;

function ensureDirectory(directory: Directory) {
  directory.create({ intermediates: true, idempotent: true });
}

function sqliteFilePath(uri: string) {
  return uri.startsWith('file://') ? decodeURIComponent(uri.slice('file://'.length)) : uri;
}

async function seedContentDatabase(db: SQLite.SQLiteDatabase) {
  const meta = await db.getFirstAsync<{ active_version: number }>(
    'SELECT active_version FROM catalog_meta WHERE id = 1',
  );
  if (meta) return;

  const snapshot = fixtureCatalog;
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(
      `INSERT INTO catalog_meta (id, active_version, staging_version, published_at, min_app_version)
       VALUES (1, ?, NULL, ?, ?)`,
      snapshot.catalogVersion,
      snapshot.publishedAt,
      snapshot.minAppVersion,
    );

    for (const genre of snapshot.genres) {
      await txn.runAsync(
        `INSERT INTO genres
          (catalog_version, id, slug, name_ja, description_ja, image_uri, image_emoji, recommendation_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        snapshot.catalogVersion,
        genre.id,
        genre.slug,
        genre.nameJa,
        genre.descriptionJa,
        genre.imageUri,
        genre.imageEmoji ?? null,
        genre.recommendationOrder,
      );
    }

    for (const word of snapshot.words) {
      await txn.runAsync(
        `INSERT INTO words
          (catalog_version, id, english, japanese, audio_uri, primary_genre_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
        snapshot.catalogVersion,
        word.id,
        word.english,
        word.japanese,
        word.audioUri,
        word.primaryGenreId,
      );
    }

    for (const relation of snapshot.genreWords) {
      await txn.runAsync(
        `INSERT INTO genre_words
          (catalog_version, genre_id, word_id, sort_order)
         VALUES (?, ?, ?, ?)`,
        snapshot.catalogVersion,
        relation.genreId,
        relation.wordId,
        relation.sortOrder,
      );
    }
  });
}

function fixtureWav(durationSeconds = 0.3, sampleRate = 8_000) {
  const sampleCount = Math.floor(durationSeconds * sampleRate);
  const bytes = new Uint8Array(44 + sampleCount * 2);
  const view = new DataView(bytes.buffer);
  const text = (offset: number, value: string) => {
    for (let index = 0; index < value.length; index += 1) view.setUint8(offset + index, value.charCodeAt(index));
  };
  text(0, 'RIFF');
  view.setUint32(4, bytes.length - 8, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, sampleCount * 2, true);
  for (let index = 0; index < sampleCount; index += 1) {
    const envelope = Math.min(index / 120, (sampleCount - index) / 120, 1);
    view.setInt16(44 + index * 2, Math.round(Math.sin((index / sampleRate) * Math.PI * 2 * 440) * 3_000 * envelope), true);
  }
  return bytes;
}

async function ensureFixtureAudio(db: SQLite.SQLiteDatabase, assetDirectory: Directory) {
  const fixtureAudio = new File(assetDirectory, 'fixture-confirmation-v2.wav');
  if (!fixtureAudio.exists) {
    fixtureAudio.create({ overwrite: false, intermediates: true });
    fixtureAudio.write(fixtureWav());
  }
  await db.runAsync(
    'UPDATE words SET audio_uri = ? WHERE catalog_version = ? AND audio_uri IS NULL',
    fixtureAudio.uri,
    fixtureCatalog.catalogVersion,
  );
}

async function initializeDatabase(): Promise<DatabaseContext> {
  const userDirectory = new Directory(Paths.document, 'ienai-voca', 'user');
  const contentDirectory = new Directory(Paths.cache, 'ienai-voca', 'content');
  const assetDirectory = new Directory(Paths.cache, 'ienai-voca', 'assets');
  ensureDirectory(userDirectory);
  ensureDirectory(contentDirectory);
  ensureDirectory(assetDirectory);

  const db = await SQLite.openDatabaseAsync(
    'user.db',
    { enableChangeListener: true },
    userDirectory.uri,
  );
  await db.execAsync(userSchemaSql);
  await db.runAsync(
    `INSERT OR IGNORE INTO schema_migrations (version, applied_at_utc) VALUES (?, ?)`,
    USER_SCHEMA_VERSION,
    new Date().toISOString(),
  );

  const contentFile = new File(contentDirectory, 'content.db');
  if (!contentFile.exists) {
    await SQLite.importDatabaseFromAssetAsync(
      'content.db',
      { assetId: require('../../../generated/catalog/seed.db') },
      contentDirectory.uri,
    );
  }
  const contentDb = await SQLite.openDatabaseAsync('content.db', {}, contentDirectory.uri);
  await contentDb.execAsync(contentSchemaSql);
  await seedContentDatabase(contentDb);
  await ensureFixtureAudio(contentDb, assetDirectory);
  const contentPath = contentDb.databasePath;
  await contentDb.closeAsync();

  // SQLite's ATTACH statement does not pass Expo's file-URI normalization layer.
  await db.runAsync('ATTACH DATABASE ? AS content', sqliteFilePath(contentPath));
  return { db, userDirectory, contentDirectory, assetDirectory };
}

export function getDatabase(): Promise<DatabaseContext> {
  databasePromise ??= initializeDatabase().catch((error) => {
    databasePromise = null;
    throw error;
  });
  return databasePromise;
}
