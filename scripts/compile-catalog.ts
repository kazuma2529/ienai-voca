import { execFile } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { promisify } from 'node:util';

import { validateCatalog } from '../src/content/catalog-validation';
import { fixtureCatalog } from '../src/data/fixture/catalog';
import { contentSchemaSql } from '../src/data/sqlite/schema';

const catalog = validateCatalog(fixtureCatalog);
const outputDirectory = resolve('generated/catalog');
const run = promisify(execFile);

function sql(value: string | number | null | undefined) {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'number') return String(value);
  return `'${value.replaceAll("'", "''")}'`;
}

function buildSqliteSeed() {
  const statements = [
    contentSchemaSql.replace('PRAGMA journal_mode = WAL;', 'PRAGMA journal_mode = DELETE;'),
    'begin;',
    `insert into catalog_meta (id, active_version, staging_version, published_at, min_app_version) values (1, ${catalog.catalogVersion}, null, ${sql(catalog.publishedAt)}, ${sql(catalog.minAppVersion)});`,
    ...catalog.genres.map((genre) => `insert into genres (catalog_version, id, slug, name_ja, description_ja, image_uri, image_emoji, recommendation_order) values (${catalog.catalogVersion}, ${sql(genre.id)}, ${sql(genre.slug)}, ${sql(genre.nameJa)}, ${sql(genre.descriptionJa)}, ${sql(genre.imageUri)}, ${sql(genre.imageEmoji)}, ${genre.recommendationOrder});`),
    ...catalog.words.map((word) => `insert into words (catalog_version, id, english, japanese, audio_uri, primary_genre_id) values (${catalog.catalogVersion}, ${sql(word.id)}, ${sql(word.english)}, ${sql(word.japanese)}, ${sql(word.audioUri)}, ${sql(word.primaryGenreId)});`),
    ...catalog.genreWords.map((item) => `insert into genre_words (catalog_version, genre_id, word_id, sort_order) values (${catalog.catalogVersion}, ${sql(item.genreId)}, ${sql(item.wordId)}, ${item.sortOrder});`),
    'commit;',
  ];
  return `${statements.join('\n')}\n`;
}

function buildSupabaseSeed() {
  const assetByOwner = new Map(catalog.assets.map((asset) => [`${asset.kind}:${asset.ownerId}`, asset]));
  const completeAssets = catalog.genres.every((genre) => assetByOwner.has(`genre-image:${genre.id}`))
    && catalog.words.every((word) => assetByOwner.has(`word-audio:${word.id}`));
  return [
    '-- Generated fixture draft. Assets must exist in Storage before production publishing.',
    'begin;',
    ...catalog.genres.map((genre) => {
      const asset = assetByOwner.get(`genre-image:${genre.id}`);
      return `insert into catalog_private.genres (id, slug, name_ja, description_ja, image_path, image_sha256, recommendation_order, is_published) values (${sql(genre.id)}, ${sql(genre.slug)}, ${sql(genre.nameJa)}, ${sql(genre.descriptionJa)}, ${sql(asset?.path)}, ${sql(asset?.sha256)}, ${genre.recommendationOrder}, true) on conflict (id) do update set slug=excluded.slug, name_ja=excluded.name_ja, description_ja=excluded.description_ja, image_path=excluded.image_path, image_sha256=excluded.image_sha256, recommendation_order=excluded.recommendation_order, is_published=true;`;
    }),
    ...catalog.words.map((word) => {
      const asset = assetByOwner.get(`word-audio:${word.id}`);
      return `insert into catalog_private.words (id, english, japanese, audio_path, audio_sha256, primary_genre_id, is_published) values (${sql(word.id)}, ${sql(word.english)}, ${sql(word.japanese)}, ${sql(asset?.path)}, ${sql(asset?.sha256)}, ${sql(word.primaryGenreId)}, true) on conflict (id) do update set english=excluded.english, japanese=excluded.japanese, audio_path=excluded.audio_path, audio_sha256=excluded.audio_sha256, primary_genre_id=excluded.primary_genre_id, is_published=true;`;
    }),
    ...catalog.genreWords.map((item) => `insert into catalog_private.genre_words (genre_id, word_id, sort_order, is_published) values (${sql(item.genreId)}, ${sql(item.wordId)}, ${item.sortOrder}, true) on conflict (genre_id, word_id) do update set sort_order=excluded.sort_order, is_published=true;`),
    completeAssets
      ? `select public.publish_catalog(${sql(catalog.minAppVersion)});`
      : '-- Development fixture has no distributable assets, so it remains a draft.',
    'commit;',
    '',
  ].join('\n');
}

async function main() {
  await mkdir(outputDirectory, { recursive: true });
  const sqliteSeedPath = resolve(outputDirectory, 'seed-content.sql');
  const sqliteDatabasePath = resolve(outputDirectory, 'seed.db');
  await Promise.all([
    writeFile(resolve(outputDirectory, 'catalog.json'), `${JSON.stringify(catalog, null, 2)}\n`),
    writeFile(resolve(outputDirectory, 'asset-registry.json'), `${JSON.stringify(catalog.assets, null, 2)}\n`),
    writeFile(
      resolve(outputDirectory, 'supabase-seed.sql'),
      buildSupabaseSeed(),
    ),
    writeFile(sqliteSeedPath, buildSqliteSeed()),
  ]);
  await rm(sqliteDatabasePath, { force: true });
  await run('sqlite3', [sqliteDatabasePath, `.read ${sqliteSeedPath}`]);
  process.stdout.write(`compiled catalog v${catalog.catalogVersion} -> ${outputDirectory}\n`);
}

void main();
