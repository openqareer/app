import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import {
  LIVENESS_RESERVE_MAX,
  LONG_UNSEEN_MS,
  SELECTION_LIVENESS_TABLE,
  SELECTION_LIVENESS_TOP,
  markSelectionLivenessChecked,
  markSelectionLivenessTried,
  requestSelectionLiveness,
  type SelectionPlaces,
} from './selectionLiveness';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const DAY = 86_400_000;
const NOW = Date.parse('2026-12-29T12:00:00.000Z');
const places = (prefix: string, count: number): string[][] =>
  Array.from({ length: count }, (_, n) => [`${prefix}:${n}`]);
const request = (older: number): SelectionPlaces => ({
  top: places('top', SELECTION_LIVENESS_TOP),
  older: places('old', older),
});

function queueDatabase(): DatabaseSync {
  const database = new DatabaseSync(':memory:');
  database.exec(SELECTION_LIVENESS_TABLE);
  return database;
}

function queued(database: DatabaseSync, prefix: string, sinceMs = NOW): string[] {
  return (
    database
      .prepare(
        `SELECT vacancy_id AS id FROM selection_liveness
          WHERE vacancy_id LIKE ? AND requested_ms >= ? ORDER BY rank`,
      )
      .all(`${prefix}:%`, sinceMs) as { id: string }[]
  ).map((row) => row.id);
}

describe('B941: давно не виденные в очереди сверки', () => {
  it('занимают не больше 200 из 600 мест, остальное — верх по соответствию', () => {
    const database = queueDatabase();
    requestSelectionLiveness(database, request(250), NOW);

    expect(queued(database, 'old')).toHaveLength(LIVENESS_RESERVE_MAX);
    expect(queued(database, 'top')).toHaveLength(SELECTION_LIVENESS_TOP - LIVENESS_RESERVE_MAX);
    expect(queued(database, 'old')[0]).toBe('old:0');
  });

  it('без давно не виденных верх занимает все 600 мест', () => {
    const database = queueDatabase();
    requestSelectionLiveness(database, request(0), NOW);

    expect(queued(database, 'top')).toHaveLength(SELECTION_LIVENESS_TOP);
  });

  it('проверенная и открытая уступает место следующей, пока не пройдёт 30 дней', () => {
    const database = queueDatabase();
    requestSelectionLiveness(database, request(201), NOW);
    expect(queued(database, 'old')).not.toContain('old:200');
    markSelectionLivenessChecked(database, 'old:0', NOW);

    const tomorrow = NOW + 4 * DAY;
    requestSelectionLiveness(database, request(201), tomorrow);
    const next = queued(database, 'old', tomorrow);
    expect(next).toContain('old:200');
    expect(next).not.toContain('old:0');
  });

  it('подтверждённая возвращается в резерв через 30 дней', () => {
    const database = queueDatabase();
    requestSelectionLiveness(database, request(1), NOW);
    markSelectionLivenessChecked(database, 'old:0', NOW);

    requestSelectionLiveness(database, request(1), NOW + 4 * DAY);
    expect(queued(database, 'old', NOW + 4 * DAY)).toEqual([]);

    const monthLater = NOW + LONG_UNSEEN_MS + DAY;
    requestSelectionLiveness(database, request(1), monthLater);
    expect(queued(database, 'old', monthLater)).toEqual(['old:0']);
  });

  it('сначала ни разу не спрошенные, потом самые давние ответы', () => {
    const database = queueDatabase();
    requestSelectionLiveness(database, request(3), NOW);
    markSelectionLivenessTried(database, 'old:0', NOW + 2 * DAY);
    markSelectionLivenessTried(database, 'old:1', NOW + DAY);

    requestSelectionLiveness(database, request(3), NOW + 4 * DAY);

    expect(queued(database, 'old')).toEqual(['old:2', 'old:1', 'old:0']);
  });
});

describe('B941: такт не ходит по кругу за подтверждённой давней записью', () => {
  const vacancy = (id: string): UnifiedVacancy => {
    const at = new Date(Date.now() - 45 * DAY).toISOString();
    return {
      id,
      fingerprint: id,
      title: 'Role',
      company: 'Company',
      description: '',
      requiredSkills: [],
      url: `https://example.com/${id}`,
      provenance: {
        sourceType: 'rss',
        sourceId: 'src-other',
        sourceUrl: `https://example.com/${id}`,
        observedAt: at,
      } as UnifiedVacancy['provenance'],
      publishedAt: at,
      status: 'active',
    };
  };

  it('после ответа «открыта» не спрашивает её назавтра, через 30 дней спрашивает', () => {
    const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    const id = 'src-other:old';
    pool.mergeSourceSlice('src-other', [vacancy(id)]);
    const now = Date.now();
    pool.requestSelectionLiveness({ top: [], older: [[id]] }, now);
    expect(pool.dueSelectionLiveness(10, now)).toEqual([id]);

    pool.markSelectionLivenessChecked(id, now);

    expect(pool.dueSelectionLiveness(10, now + 2 * DAY)).toEqual([]);
    pool.requestSelectionLiveness({ top: [[id]], older: [] }, now + 31 * DAY);
    expect(pool.dueSelectionLiveness(10, now + 31 * DAY)).toEqual([id]);
    pool.close();
  });
});
