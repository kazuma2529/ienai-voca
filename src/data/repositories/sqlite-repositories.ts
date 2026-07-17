import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  CatalogRepository,
  GenreProgressRepository,
  PreferenceRepository,
  StudyRecordRepository,
  WordStateRepository,
} from '@/domain/repositories';
import { calculateStreak, completionMetrics } from '@/domain/study';
import type {
  Genre,
  GenreSortMode,
  GenreSummary,
  LearningWord,
  RecordSummary,
  ReviewGroup,
  ReviewWord,
  StoredWordStatus,
  WordFilter,
  WordStatus,
} from '@/domain/types';

type GenreRow = {
  id: string;
  slug: string;
  name_ja: string;
  description_ja: string;
  image_uri: string | null;
  image_emoji: string | null;
  recommendation_order: number;
  completed?: number;
};

const toGenre = (row: GenreRow): Genre => ({
  id: row.id,
  slug: row.slug,
  nameJa: row.name_ja,
  descriptionJa: row.description_ja,
  imageUri: row.image_uri,
  ...(row.image_emoji ? { imageEmoji: row.image_emoji } : {}),
  recommendationOrder: row.recommendation_order,
});

const activeVersionSql = '(SELECT active_version FROM content.catalog_meta WHERE id = 1)';

function escapeLike(input: string) {
  return input.trim().replace(/[\\%_]/g, (value) => `\\${value}`);
}

export class SqliteCatalogRepository implements CatalogRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  async getActiveVersion() {
    const row = await this.db.getFirstAsync<{ active_version: number }>(
      'SELECT active_version FROM content.catalog_meta WHERE id = 1',
    );
    if (!row) throw new Error('有効なカタログがありません。');
    return row.active_version;
  }

  async listGenres(query: string, sortMode: GenreSortMode): Promise<GenreSummary[]> {
    const escaped = escapeLike(query);
    const search = `%${escaped}%`;
    const order =
      sortMode === 'incomplete-first'
        ? 'completed ASC, g.recommendation_order ASC, g.name_ja ASC, g.id ASC'
        : 'g.recommendation_order ASC, g.name_ja ASC, g.id ASC';
    const rows = await this.db.getAllAsync<GenreRow>(
      `SELECT g.*,
              CASE WHEN COALESCE(p.completed, 0) = 1 THEN 1 ELSE 0 END AS completed
       FROM content.genres g
       LEFT JOIN genre_progress p ON p.genre_id = g.id
       WHERE g.catalog_version = ${activeVersionSql}
         AND (? = '%%' OR g.name_ja LIKE ? ESCAPE '\\' OR g.description_ja LIKE ? ESCAPE '\\')
       ORDER BY ${order}`,
      search,
      search,
      search,
    );
    return rows.map((row) => ({ ...toGenre(row), completed: row.completed === 1 }));
  }

  async getGenre(id: string): Promise<Genre | null> {
    const row = await this.db.getFirstAsync<GenreRow>(
      `SELECT * FROM content.genres
       WHERE catalog_version = ${activeVersionSql} AND id = ?`,
      id,
    );
    return row ? toGenre(row) : null;
  }

  async listGenreWords(genreId: string, filter: WordFilter): Promise<LearningWord[]> {
    type Row = {
      id: string;
      english: string;
      japanese: string;
      audio_uri: string | null;
      primary_genre_id: string | null;
      sort_order: number;
      status: WordStatus;
    };
    const rows = await this.db.getAllAsync<Row>(
      `SELECT w.id, w.english, w.japanese, w.audio_uri, w.primary_genre_id,
              gw.sort_order, COALESCE(ws.status, 'none') AS status
       FROM content.genre_words gw
       JOIN content.words w
         ON w.catalog_version = gw.catalog_version AND w.id = gw.word_id
       LEFT JOIN word_states ws ON ws.word_id = w.id
       WHERE gw.catalog_version = ${activeVersionSql}
         AND gw.genre_id = ?
         AND (? = 'all' OR ws.status = ?)
       ORDER BY gw.sort_order ASC, w.id ASC`,
      genreId,
      filter,
      filter,
    );
    return rows.map((row) => ({
      id: row.id,
      english: row.english,
      japanese: row.japanese,
      audioUri: row.audio_uri,
      primaryGenreId: row.primary_genre_id,
      position: row.sort_order,
      status: row.status,
    }));
  }

  async countGenreWords(genreId: string): Promise<Record<WordFilter, number>> {
    const rows = await this.db.getAllAsync<{ status: WordStatus; count: number }>(
      `SELECT COALESCE(ws.status, 'none') AS status, COUNT(*) AS count
       FROM content.genre_words gw
       LEFT JOIN word_states ws ON ws.word_id = gw.word_id
       WHERE gw.catalog_version = ${activeVersionSql} AND gw.genre_id = ?
       GROUP BY COALESCE(ws.status, 'none')`,
      genreId,
    );
    const counts: Record<WordFilter, number> = { all: 0, uncertain: 0, difficult: 0 };
    for (const row of rows) {
      counts.all += row.count;
      if (row.status === 'uncertain' || row.status === 'difficult') counts[row.status] = row.count;
    }
    return counts;
  }

  async listReview(status: StoredWordStatus): Promise<ReviewGroup[]> {
    type Row = GenreRow & {
      word_id: string;
      english: string;
      japanese: string;
      audio_uri: string | null;
      primary_genre_id: string | null;
      status: StoredWordStatus;
    };
    const rows = await this.db.getAllAsync<Row>(
      `WITH candidates AS (
        SELECT g.*, w.id AS word_id, w.english, w.japanese, w.audio_uri,
               w.primary_genre_id, ws.status, gw.sort_order,
               ROW_NUMBER() OVER (
                 PARTITION BY w.id
                 ORDER BY CASE WHEN w.primary_genre_id = g.id THEN 0 ELSE 1 END,
                          g.recommendation_order ASC, g.id ASC
               ) AS representative_rank
        FROM word_states ws
        JOIN content.words w
          ON w.id = ws.word_id AND w.catalog_version = ${activeVersionSql}
        JOIN content.genre_words gw
          ON gw.word_id = w.id AND gw.catalog_version = w.catalog_version
        JOIN content.genres g
          ON g.id = gw.genre_id AND g.catalog_version = gw.catalog_version
        WHERE ws.status = ?
      )
      SELECT * FROM candidates
      WHERE representative_rank = 1
      ORDER BY recommendation_order ASC, id ASC, sort_order ASC, word_id ASC`,
      status,
    );

    const grouped = new Map<string, ReviewGroup>();
    for (const row of rows) {
      const group = grouped.get(row.id) ?? { genre: toGenre(row), words: [] };
      const word: ReviewWord = {
        id: row.word_id,
        english: row.english,
        japanese: row.japanese,
        audioUri: row.audio_uri,
        primaryGenreId: row.primary_genre_id,
        status: row.status,
      };
      group.words.push(word);
      grouped.set(row.id, group);
    }
    return [...grouped.values()];
  }
}

export class SqliteWordStateRepository implements WordStateRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  async setStatus(wordId: string, status: WordStatus) {
    await this.db.withExclusiveTransactionAsync(async (txn) => {
      if (status === 'none') {
        await txn.runAsync('DELETE FROM word_states WHERE word_id = ?', wordId);
        return;
      }
      await txn.runAsync(
        `INSERT INTO word_states (word_id, status, updated_at_utc)
         VALUES (?, ?, ?)
         ON CONFLICT(word_id) DO UPDATE SET
           status = excluded.status,
           updated_at_utc = excluded.updated_at_utc`,
        wordId,
        status,
        new Date().toISOString(),
      );
    });
  }
}

export class SqliteGenreProgressRepository implements GenreProgressRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  async listCompletedIds() {
    const rows = await this.db.getAllAsync<{ genre_id: string }>(
      'SELECT genre_id FROM genre_progress WHERE completed = 1',
    );
    return rows.map((row) => row.genre_id);
  }

  async saveCompletedIds(ids: ReadonlySet<string>) {
    const now = new Date().toISOString();
    await this.db.withExclusiveTransactionAsync(async (txn) => {
      const current = await txn.getAllAsync<{ genre_id: string }>(
        'SELECT genre_id FROM genre_progress WHERE completed = 1',
      );
      for (const row of current) {
        if (!ids.has(row.genre_id)) {
          await txn.runAsync(
            `UPDATE genre_progress
             SET completed = 0, completed_at_utc = NULL, updated_at_utc = ?
             WHERE genre_id = ?`,
            now,
            row.genre_id,
          );
        }
      }
      for (const id of ids) {
        await txn.runAsync(
          `INSERT INTO genre_progress
             (genre_id, completed, completed_at_utc, updated_at_utc)
           VALUES (?, 1, ?, ?)
           ON CONFLICT(genre_id) DO UPDATE SET
             completed = 1,
             completed_at_utc = CASE
               WHEN genre_progress.completed = 1 THEN genre_progress.completed_at_utc
               ELSE excluded.completed_at_utc
             END,
             updated_at_utc = excluded.updated_at_utc`,
          id,
          now,
          now,
        );
      }
    });
  }
}

export class SqliteStudyRecordRepository implements StudyRecordRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  async getSummary(): Promise<RecordSummary> {
    const [genreCounts, wordCounts, studyTotal, dailyRows, previewRows] = await Promise.all([
      this.db.getFirstAsync<{ total: number; completed: number }>(
        `SELECT COUNT(*) AS total,
                SUM(CASE WHEN COALESCE(p.completed, 0) = 1 THEN 1 ELSE 0 END) AS completed
         FROM content.genres g
         LEFT JOIN genre_progress p ON p.genre_id = g.id
         WHERE g.catalog_version = ${activeVersionSql}`,
      ),
      this.db.getAllAsync<{ status: StoredWordStatus; count: number }>(
        `SELECT ws.status, COUNT(DISTINCT ws.word_id) AS count
         FROM word_states ws
         JOIN content.words w
           ON w.id = ws.word_id AND w.catalog_version = ${activeVersionSql}
         GROUP BY ws.status`,
      ),
      this.db.getFirstAsync<{ total: number }>(
        'SELECT COALESCE(SUM(active_seconds), 0) AS total FROM daily_study_stats',
      ),
      this.db.getAllAsync<{ local_date: string; active_seconds: number }>(
        'SELECT local_date, active_seconds FROM daily_study_stats ORDER BY local_date DESC',
      ),
      this.db.getAllAsync<GenreRow & { completed_at_utc: string }>(
        `SELECT g.*, p.completed_at_utc
         FROM genre_progress p
         JOIN content.genres g
           ON g.id = p.genre_id AND g.catalog_version = ${activeVersionSql}
         WHERE p.completed = 1 AND p.completed_at_utc IS NOT NULL
         ORDER BY p.completed_at_utc DESC
         LIMIT 6`,
      ),
    ]);

    const totalGenres = genreCounts?.total ?? 0;
    const completedGenres = genreCounts?.completed ?? 0;
    const metrics = completionMetrics(completedGenres, totalGenres);
    const byStatus = Object.fromEntries(wordCounts.map((row) => [row.status, row.count]));
    return {
      streakDays: calculateStreak(dailyRows),
      totalStudySeconds: studyTotal?.total ?? 0,
      completedGenres,
      totalGenres,
      remainingGenres: metrics.remaining,
      completionRate: metrics.rate,
      uncertainWords: byStatus.uncertain ?? 0,
      difficultWords: byStatus.difficult ?? 0,
      completedPreview: previewRows.map((row) => ({
        ...toGenre(row),
        completedAtUtc: row.completed_at_utc,
      })),
    };
  }

  async addActiveSeconds(input: {
    localDate: string;
    seconds: number;
    startedAtUtc: string;
    endedAtUtc: string;
  }) {
    if (input.seconds <= 0) return;
    await this.db.withExclusiveTransactionAsync(async (txn) => {
      await txn.runAsync(
        `INSERT INTO daily_study_stats (local_date, active_seconds, updated_at_utc)
         VALUES (?, ?, ?)
         ON CONFLICT(local_date) DO UPDATE SET
           active_seconds = daily_study_stats.active_seconds + excluded.active_seconds,
           updated_at_utc = excluded.updated_at_utc`,
        input.localDate,
        input.seconds,
        input.endedAtUtc,
      );
      await txn.runAsync(
        `INSERT INTO study_sessions
           (id, started_at_utc, ended_at_utc, local_date, active_seconds)
         VALUES (?, ?, ?, ?, ?)`,
        Crypto.randomUUID(),
        input.startedAtUtc,
        input.endedAtUtc,
        input.localDate,
        input.seconds,
      );
    });
  }
}

export class SqlitePreferenceRepository implements PreferenceRepository {
  constructor(private readonly db: SQLiteDatabase) {}

  async get<T extends string>(key: string, fallback: T): Promise<T> {
    const row = await this.db.getFirstAsync<{ value: string }>(
      'SELECT value FROM app_preferences WHERE key = ?',
      key,
    );
    return (row?.value as T | undefined) ?? fallback;
  }

  async set(key: string, value: string) {
    await this.db.runAsync(
      `INSERT INTO app_preferences (key, value, updated_at_utc)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at_utc = excluded.updated_at_utc`,
      key,
      value,
      new Date().toISOString(),
    );
  }
}
