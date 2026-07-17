import { isMinimumVersionCompatible, validateCatalog } from '@/content/catalog-validation';
import { fixtureCatalog } from '@/data/fixture/catalog';

describe('catalog validation', () => {
  it('accepts the bundled catalog', () => {
    expect(validateCatalog(fixtureCatalog)).toBe(fixtureCatalog);
  });

  it('rejects duplicate IDs and broken references', () => {
    const broken = {
      ...fixtureCatalog,
      genres: [...fixtureCatalog.genres, fixtureCatalog.genres[0]!],
      genreWords: [...fixtureCatalog.genreWords, { genreId: 'missing', wordId: 'missing', sortOrder: 1 }],
    };
    expect(() => validateCatalog(broken)).toThrow(/重複/);
    expect(() => validateCatalog(broken)).toThrow(/参照切れ/);
  });

  it('compares minimum app versions segment by segment', () => {
    expect(isMinimumVersionCompatible(null, '1.0.0')).toBe(true);
    expect(isMinimumVersionCompatible('1.0.0', '1.0.0')).toBe(true);
    expect(isMinimumVersionCompatible('1.2.0', '1.10.0')).toBe(true);
    expect(isMinimumVersionCompatible('2.0.0', '1.99.0')).toBe(false);
  });

  it('requires complete assets for a remotely published catalog', () => {
    const noAssets = { ...fixtureCatalog, assets: [] };
    expect(() => validateCatalog(noAssets, { requireAssets: true })).toThrow(/画像が不足/);
    expect(() => validateCatalog(noAssets, { requireAssets: true })).toThrow(/音声が不足/);
  });
});
