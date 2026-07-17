import { validateCatalog } from '../src/content/catalog-validation';
import { fixtureCatalog } from '../src/data/fixture/catalog';

const catalog = validateCatalog(fixtureCatalog);
process.stdout.write(
  `catalog v${catalog.catalogVersion}: ${catalog.genres.length} genres, ${catalog.words.length} words, ${catalog.genreWords.length} relations, ${catalog.assets.length} assets\n`,
);
