import type {
  Genre,
  GenreSortMode,
  GenreSummary,
  LearningWord,
  RecordSummary,
  ReviewGroup,
  StoredWordStatus,
  WordFilter,
  WordStatus,
} from '@/domain/types';

export interface CatalogRepository {
  getActiveVersion(): Promise<number>;
  listGenres(query: string, sortMode: GenreSortMode): Promise<GenreSummary[]>;
  getGenre(id: string): Promise<Genre | null>;
  listGenreWords(genreId: string, filter: WordFilter): Promise<LearningWord[]>;
  countGenreWords(genreId: string): Promise<Record<WordFilter, number>>;
  listReview(status: StoredWordStatus): Promise<ReviewGroup[]>;
}

export interface WordStateRepository {
  setStatus(wordId: string, status: WordStatus): Promise<void>;
}

export interface GenreProgressRepository {
  listCompletedIds(): Promise<string[]>;
  saveCompletedIds(ids: ReadonlySet<string>): Promise<void>;
}

export interface StudyRecordRepository {
  getSummary(): Promise<RecordSummary>;
  addActiveSeconds(input: {
    localDate: string;
    seconds: number;
    startedAtUtc: string;
    endedAtUtc: string;
  }): Promise<void>;
}

export interface PreferenceRepository {
  get<T extends string>(key: string, fallback: T): Promise<T>;
  set(key: string, value: string): Promise<void>;
}

export interface CatalogSyncService {
  checkForUpdates(options?: { force?: boolean; signal?: AbortSignal }): Promise<
    | { status: 'disabled' | 'offline' | 'unchanged' | 'throttled' }
    | { status: 'updated'; version: number }
  >;
}

export interface AudioService {
  configure(): Promise<void>;
  play(uri: string | null): Promise<void>;
  stop(): void;
  dispose(): void;
}
