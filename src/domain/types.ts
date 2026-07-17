export type WordStatus = 'none' | 'uncertain' | 'difficult';
export type StoredWordStatus = Exclude<WordStatus, 'none'>;
export type GenreSortMode = 'recommended' | 'incomplete-first';
export type WordFilter = 'all' | StoredWordStatus;

export type CatalogAsset = {
  kind: 'genre-image' | 'word-audio';
  ownerId: string;
  bucket: 'genre-images' | 'word-audio';
  path: string;
  sha256: string;
};

export type Genre = {
  id: string;
  slug: string;
  nameJa: string;
  descriptionJa: string;
  imageUri: string | null;
  imageEmoji?: string;
  recommendationOrder: number;
};

export type Word = {
  id: string;
  english: string;
  japanese: string;
  audioUri: string | null;
  primaryGenreId: string | null;
};

export type GenreWord = {
  genreId: string;
  wordId: string;
  sortOrder: number;
};

export type CatalogSnapshot = {
  catalogVersion: number;
  publishedAt: string;
  minAppVersion: string | null;
  genres: Genre[];
  words: Word[];
  genreWords: GenreWord[];
  assets: CatalogAsset[];
};

export type GenreSummary = Genre & {
  completed: boolean;
};

export type LearningWord = Word & {
  position: number;
  status: WordStatus;
};

export type ReviewWord = Word & {
  status: StoredWordStatus;
};

export type ReviewGroup = {
  genre: Genre;
  words: ReviewWord[];
};

export type CompletedGenrePreview = Genre & {
  completedAtUtc: string;
};

export type RecordSummary = {
  streakDays: number;
  totalStudySeconds: number;
  completedGenres: number;
  totalGenres: number;
  remainingGenres: number;
  completionRate: number;
  uncertainWords: number;
  difficultWords: number;
  completedPreview: CompletedGenrePreview[];
};
