import NetInfo from '@react-native-community/netinfo';
import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import { Directory, File } from 'expo-file-system';
import { fetch } from 'expo/fetch';
import type { SQLiteDatabase } from 'expo-sqlite';

import { isMinimumVersionCompatible, validateCatalog } from '@/content/catalog-validation';
import type { CatalogSyncService, PreferenceRepository } from '@/domain/repositories';
import type { CatalogAsset } from '@/domain/types';

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

function hex(buffer: ArrayBuffer) {
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function mapWithConcurrency<T, R>(
  values: readonly T[],
  concurrency: number,
  task: (value: T) => Promise<R>,
) {
  const results: R[] = new Array(values.length);
  let nextIndex = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, values.length) }, async () => {
      while (nextIndex < values.length) {
        const index = nextIndex;
        nextIndex += 1;
        const value = values[index];
        if (value !== undefined) results[index] = await task(value);
      }
    }),
  );
  return results;
}

export class SupabaseCatalogSyncService implements CatalogSyncService {
  constructor(
    private readonly db: SQLiteDatabase,
    private readonly preferences: PreferenceRepository,
    private readonly assetRoot: Directory,
  ) {}

  async checkForUpdates(options: { force?: boolean; signal?: AbortSignal } = {}) {
    const baseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
    const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!baseUrl || !key) return { status: 'disabled' } as const;

    const lastCheck = await this.preferences.get('last_content_check_at', '');
    if (!options.force && lastCheck && Date.now() - Date.parse(lastCheck) < SIX_HOURS_MS) {
      return { status: 'throttled' } as const;
    }

    const network = await NetInfo.fetch();
    if (network.isConnected === false) return { status: 'offline' } as const;

    const response = await fetch(`${baseUrl}/rest/v1/rpc/get_published_catalog`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: '{}',
      ...(options.signal ? { signal: options.signal } : {}),
    });
    if (!response.ok) throw new Error(`カタログ確認に失敗しました (${response.status})`);
    const snapshot = validateCatalog(await response.json(), { requireAssets: true });

    const current = await this.db.getFirstAsync<{ active_version: number }>(
      'SELECT active_version FROM content.catalog_meta WHERE id = 1',
    );
    if ((current?.active_version ?? 0) >= snapshot.catalogVersion) {
      await this.preferences.set('last_content_check_at', new Date().toISOString());
      return { status: 'unchanged' } as const;
    }
    const appVersion = Constants.expoConfig?.version ?? '1.0.0';
    if (!isMinimumVersionCompatible(snapshot.minAppVersion, appVersion)) {
      await this.preferences.set('last_content_check_at', new Date().toISOString());
      return { status: 'unchanged' } as const;
    }

    const versionDirectory = new Directory(this.assetRoot, `v${snapshot.catalogVersion}`);
    versionDirectory.create({ intermediates: true, idempotent: true });
    const localAssets = await mapWithConcurrency(snapshot.assets, 4, async (asset) =>
      this.downloadAsset(baseUrl, versionDirectory, asset, options.signal),
    );
    const assetByOwner = new Map(localAssets.map((asset) => [`${asset.kind}:${asset.ownerId}`, asset.uri]));

    await this.db.withExclusiveTransactionAsync(async (txn) => {
      const version = snapshot.catalogVersion;
      await txn.runAsync('UPDATE content.catalog_meta SET staging_version = ? WHERE id = 1', version);
      await txn.runAsync('DELETE FROM content.assets WHERE catalog_version = ?', version);
      await txn.runAsync('DELETE FROM content.genre_words WHERE catalog_version = ?', version);
      await txn.runAsync('DELETE FROM content.words WHERE catalog_version = ?', version);
      await txn.runAsync('DELETE FROM content.genres WHERE catalog_version = ?', version);

      for (const genre of snapshot.genres) {
        await txn.runAsync(
          `INSERT INTO content.genres
             (catalog_version, id, slug, name_ja, description_ja, image_uri, image_emoji, recommendation_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          version,
          genre.id,
          genre.slug,
          genre.nameJa,
          genre.descriptionJa,
          assetByOwner.get(`genre-image:${genre.id}`) ?? genre.imageUri,
          genre.imageEmoji ?? null,
          genre.recommendationOrder,
        );
      }
      for (const word of snapshot.words) {
        await txn.runAsync(
          `INSERT INTO content.words
             (catalog_version, id, english, japanese, audio_uri, primary_genre_id)
           VALUES (?, ?, ?, ?, ?, ?)`,
          version,
          word.id,
          word.english,
          word.japanese,
          assetByOwner.get(`word-audio:${word.id}`) ?? word.audioUri,
          word.primaryGenreId,
        );
      }
      for (const relation of snapshot.genreWords) {
        await txn.runAsync(
          `INSERT INTO content.genre_words
             (catalog_version, genre_id, word_id, sort_order)
           VALUES (?, ?, ?, ?)`,
          version,
          relation.genreId,
          relation.wordId,
          relation.sortOrder,
        );
      }
      for (const [index, asset] of snapshot.assets.entries()) {
        const local = localAssets[index];
        if (!local) throw new Error('アセットのローカル参照がありません。');
        await txn.runAsync(
          `INSERT INTO content.assets
             (catalog_version, kind, owner_id, bucket, remote_path, sha256, local_uri)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          version,
          asset.kind,
          asset.ownerId,
          asset.bucket,
          asset.path,
          asset.sha256,
          local.uri,
        );
      }
      await txn.runAsync(
        `UPDATE content.catalog_meta
         SET active_version = ?, staging_version = NULL, published_at = ?, min_app_version = ?
         WHERE id = 1`,
        version,
        snapshot.publishedAt,
        snapshot.minAppVersion,
      );
    });
    await this.preferences.set('last_content_check_at', new Date().toISOString());
    return { status: 'updated', version: snapshot.catalogVersion } as const;
  }

  private async downloadAsset(
    baseUrl: string,
    directory: Directory,
    asset: CatalogAsset,
    signal?: AbortSignal,
  ) {
    const safeName = `${asset.kind}-${asset.ownerId}-${asset.sha256.slice(0, 12)}`.replace(
      /[^a-zA-Z0-9._-]/g,
      '_',
    );
    const extension = asset.path.split('.').pop() ?? 'bin';
    const file = new File(directory, `${safeName}.${extension}`);
    const response = await fetch(`${baseUrl}/storage/v1/object/public/${asset.bucket}/${asset.path}`, {
      ...(signal ? { signal } : {}),
    });
    if (!response.ok) throw new Error(`アセット取得に失敗しました: ${asset.path}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const digest = hex(await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, bytes));
    if (digest.toLowerCase() !== asset.sha256.toLowerCase()) {
      throw new Error(`アセットのハッシュが一致しません: ${asset.path}`);
    }
    file.create({ overwrite: true, intermediates: true });
    file.write(bytes);
    return { ...asset, uri: file.uri };
  }
}
