import type { CatalogSnapshot } from '@/domain/types';

export class CatalogValidationError extends Error {
  constructor(readonly issues: string[]) {
    super(`カタログが不正です:\n${issues.map((issue) => `- ${issue}`).join('\n')}`);
    this.name = 'CatalogValidationError';
  }
}

function duplicates(values: string[]) {
  const seen = new Set<string>();
  return [...new Set(values.filter((value) => (seen.has(value) ? true : !seen.add(value))))];
}

export function validateCatalog(value: unknown, options: { requireAssets?: boolean } = {}): CatalogSnapshot {
  if (!value || typeof value !== 'object') throw new CatalogValidationError(['ルートがオブジェクトではありません']);
  const snapshot = value as Partial<CatalogSnapshot>;
  const issues: string[] = [];

  if (!Number.isSafeInteger(snapshot.catalogVersion) || (snapshot.catalogVersion ?? 0) < 1) {
    issues.push('catalogVersion は1以上の整数が必要です');
  }
  if (!snapshot.publishedAt || Number.isNaN(Date.parse(snapshot.publishedAt))) {
    issues.push('publishedAt は有効な日時が必要です');
  }
  if (!Array.isArray(snapshot.genres)) issues.push('genres が配列ではありません');
  if (!Array.isArray(snapshot.words)) issues.push('words が配列ではありません');
  if (!Array.isArray(snapshot.genreWords)) issues.push('genreWords が配列ではありません');
  if (!Array.isArray(snapshot.assets)) issues.push('assets が配列ではありません');
  if (issues.length > 0) throw new CatalogValidationError(issues);

  const catalog = snapshot as CatalogSnapshot;
  const genreIds = new Set(catalog.genres.map((genre) => genre.id));
  const wordIds = new Set(catalog.words.map((word) => word.id));
  for (const id of duplicates(catalog.genres.map((genre) => genre.id))) issues.push(`ジャンルIDが重複しています: ${id}`);
  for (const id of duplicates(catalog.genres.map((genre) => genre.slug))) issues.push(`slugが重複しています: ${id}`);
  for (const id of duplicates(catalog.words.map((word) => word.id))) issues.push(`単語IDが重複しています: ${id}`);
  for (const key of duplicates(catalog.genreWords.map((item) => `${item.genreId}:${item.wordId}`))) {
    issues.push(`ジャンル・単語関連が重複しています: ${key}`);
  }

  for (const genre of catalog.genres) {
    if (!genre.id || !genre.slug || !genre.nameJa || !genre.descriptionJa) issues.push(`ジャンルの必須項目が不足しています: ${genre.id || '(IDなし)'}`);
    if (!Number.isInteger(genre.recommendationOrder) || genre.recommendationOrder < 0) issues.push(`recommendationOrderが不正です: ${genre.id}`);
  }
  for (const word of catalog.words) {
    if (!word.id || !word.english || !word.japanese) issues.push(`単語の必須項目が不足しています: ${word.id || '(IDなし)'}`);
    if (word.primaryGenreId && !genreIds.has(word.primaryGenreId)) issues.push(`代表ジャンルの参照切れ: ${word.id}`);
  }
  for (const relation of catalog.genreWords) {
    if (!genreIds.has(relation.genreId)) issues.push(`関連のジャンル参照切れ: ${relation.genreId}`);
    if (!wordIds.has(relation.wordId)) issues.push(`関連の単語参照切れ: ${relation.wordId}`);
    if (!Number.isInteger(relation.sortOrder) || relation.sortOrder < 0) issues.push(`sortOrderが不正です: ${relation.genreId}:${relation.wordId}`);
  }

  const assetKeys = catalog.assets.map((asset) => `${asset.kind}:${asset.ownerId}`);
  const assetKeySet = new Set(assetKeys);
  for (const key of duplicates(assetKeys)) issues.push(`アセット所有者が重複しています: ${key}`);
  for (const asset of catalog.assets) {
    const ownerExists = asset.kind === 'genre-image' ? genreIds.has(asset.ownerId) : wordIds.has(asset.ownerId);
    if (!ownerExists) issues.push(`アセットの所有者参照切れ: ${asset.kind}:${asset.ownerId}`);
    if (!/^[a-f\d]{64}$/i.test(asset.sha256)) issues.push(`SHA-256が不正です: ${asset.path}`);
    if (!asset.path || asset.path.startsWith('/') || asset.path.includes('..')) issues.push(`Storageパスが不正です: ${asset.path}`);
    if ((asset.kind === 'genre-image' && asset.bucket !== 'genre-images') || (asset.kind === 'word-audio' && asset.bucket !== 'word-audio')) {
      issues.push(`アセット種別とバケットが一致しません: ${asset.path}`);
    }
  }
  if (options.requireAssets) {
    for (const genre of catalog.genres) {
      if (!assetKeySet.has(`genre-image:${genre.id}`)) issues.push(`ジャンル画像が不足しています: ${genre.id}`);
    }
    for (const word of catalog.words) {
      if (!assetKeySet.has(`word-audio:${word.id}`)) issues.push(`発音音声が不足しています: ${word.id}`);
    }
  }

  if (issues.length > 0) throw new CatalogValidationError(issues);
  return catalog;
}

export function isMinimumVersionCompatible(minimum: string | null, current: string) {
  if (!minimum) return true;
  const parse = (version: string) => version.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const left = parse(minimum);
  const right = parse(current);
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    if ((left[index] ?? 0) !== (right[index] ?? 0)) return (left[index] ?? 0) < (right[index] ?? 0);
  }
  return true;
}
