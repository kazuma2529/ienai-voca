import type { CatalogAsset, CatalogSnapshot, Genre, GenreWord, Word } from '@/domain/types';

const genreSource: [string, string, string, string][] = [
  ['stars', '星座', '星や星座の名前を学ぶ', '🌌'],
  ['buildings', '建物', '家や施設など建物の単語', '🏢'],
  ['organs', '臓器', '体のしくみを表す単語', '🫀'],
  ['insects', '虫', '身近な虫の名前を学ぶ', '🪲'],
  ['weather', '天気', '天候・気象の英単語', '🌤️'],
  ['emotions', '感情', '気持ちや感情を表す単語', '😊'],
  ['medical', '病院・診療科', '医療や診療科の英単語', '🏥'],
  ['cooking', '料理', '食べ物や料理の英単語', '🍝'],
  ['tools', '道具', '日用品・道具の英単語', '🔧'],
  ['vehicles', '乗り物', '乗り物・交通の英単語', '🚙'],
  ['plants', '植物・花', '植物や花の英単語', '🌳'],
  ['appliances', '家電・機器', '家電や機器の英単語', '💻'],
];

const genres: Genre[] = genreSource.map(([slug, nameJa, descriptionJa, imageEmoji], index) => ({
  id: `genre-${slug}`,
  slug,
  nameJa,
  descriptionJa,
  imageUri: null,
  imageEmoji,
  recommendationOrder: index + 1,
}));

const wordSource: [string, string, string, string][] = [
  ['orion', 'Orion', 'オリオン座', 'stars'],
  ['andromeda', 'Andromeda', 'アンドロメダ座', 'stars'],
  ['scorpio', 'Scorpius', 'さそり座', 'stars'],
  ['apartment', 'apartment building', '集合住宅', 'buildings'],
  ['warehouse', 'warehouse', '倉庫', 'buildings'],
  ['liver', 'liver', '肝臓', 'organs'],
  ['kidney', 'kidney', '腎臓', 'organs'],
  ['beetle', 'beetle', '甲虫', 'insects'],
  ['dragonfly', 'dragonfly', 'トンボ', 'insects'],
  ['drizzle', 'drizzle', '霧雨', 'weather'],
  ['humidity', 'humidity', '湿度', 'weather'],
  ['relief', 'relief', '安堵', 'emotions'],
  ['frustration', 'frustration', 'いらだち', 'emotions'],
  ['reception', 'reception desk', '受付', 'medical'],
  ['maternity', 'maternity clinic', '産婦人科クリニック', 'medical'],
  ['dermatology', 'dermatology clinic', '皮膚科クリニック', 'medical'],
  ['pharmacy', 'pharmacy', '薬局', 'medical'],
  ['pediatrics', 'pediatrics', '小児科', 'medical'],
  ['radiology', 'radiology', '放射線科', 'medical'],
  ['waiting-room', 'waiting room', '待合室', 'medical'],
  ['outpatient', 'outpatient department', '外来', 'medical'],
  ['emergency', 'emergency room', '救急外来', 'medical'],
  ['risotto', 'risotto', 'リゾット', 'cooking'],
  ['bouillabaisse', 'bouillabaisse', 'ブイヤベース', 'cooking'],
  ['wrench', 'adjustable wrench', 'モンキーレンチ', 'tools'],
  ['sedan', 'sedan', 'セダン', 'vehicles'],
  ['tulip', 'tulip', 'チューリップ', 'plants'],
  ['humidifier', 'humidifier', '加湿器', 'appliances'],
];

const words: Word[] = wordSource.map(([slug, english, japanese, genreSlug]) => ({
  id: `word-${slug}`,
  english,
  japanese,
  audioUri: null,
  primaryGenreId: `genre-${genreSlug}`,
}));

const genreWords: GenreWord[] = wordSource.map(([slug, , , genreSlug], index) => ({
  genreId: `genre-${genreSlug}`,
  wordId: `word-${slug}`,
  sortOrder:
    wordSource.slice(0, index + 1).filter((source) => source[3] === genreSlug).length,
}));

const fixtureAssets: CatalogAsset[] = [
  ...genreSource.map(([slug]) => ({
    kind: 'genre-image' as const,
    ownerId: `genre-${slug}`,
    bucket: 'genre-images' as const,
    path: 'fixtures/v1/genre-default.png',
    sha256: '37c7752e0ee35ca64d719a8ca24db02170f563b4b36cb643a2f09fbab42b684a',
  })),
  ...wordSource.map(([slug]) => ({
    kind: 'word-audio' as const,
    ownerId: `word-${slug}`,
    bucket: 'word-audio' as const,
    path: 'fixtures/v1/word-confirmation.m4a',
    sha256: '51c754bff2b4317305e489c8383861d93c8623e7ed775aaa9f8b06f931387673',
  })),
];

export const fixtureCatalog: CatalogSnapshot = {
  catalogVersion: 1,
  publishedAt: '2026-07-16T00:00:00.000Z',
  minAppVersion: null,
  genres,
  words,
  genreWords,
  assets: fixtureAssets,
};
