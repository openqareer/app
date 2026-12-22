import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  MIGRATION_23,
  MIGRATION_35,
  VACANCY_CLUSTER_INPUT_TABLE,
  VACANCY_POOL_INDEX_TABLE,
} from '../data/sqliteSchema';
import { buildSemanticMatchQuery } from './semanticMatchQuery';
import { SEMANTIC_COVER_INDEX } from '../data/titleParseSchema';
import { VACANCY_POOL_TEXT_TABLE } from './poolText';
import { storedHhSampleByRole } from './storedHhSampleQuery';

/**
 * B725: ветка подбора проверяла уровень и название по строке таблицы — на
 * проде 227 тыс. случайных чтений `vacancy_semantic` на функцию `eng`
 * (397 МБ). Покрывающий индекс отвечает фильтрам из самого индекса.
 */
describe('покрывающий индекс подбора (B725)', () => {
  let database: DatabaseSync;

  beforeEach(() => {
    database = new DatabaseSync(':memory:');
    database.exec(MIGRATION_35);
    database.exec(VACANCY_POOL_INDEX_TABLE);
    database.exec(VACANCY_CLUSTER_INPUT_TABLE);
  });

  function seed(id: string, code: string, level: number | null, published: number, title = id) {
    database
      .prepare(
        'INSERT INTO vacancy_semantic (id, function_code, level_rank, title_key, published_ms, is_remote) VALUES (?,?,?,?,?,0)',
      )
      .run(id, code, level, title, published);
    database
      .prepare(
        'INSERT INTO vacancy_pool_index (id, source_id, published_ms, observed_ms, is_active, is_remote, url, search_text, expired) VALUES (?,?,?,?,1,0,?,?,0)',
      )
      .run(id, 'src', published, published, `https://x/${id}`, id);
    database
      .prepare('INSERT INTO vacancy_cluster_input (id, cluster_json) VALUES (?, ?)')
      .run(id, JSON.stringify({ id, location: id.startsWith('msk') ? 'Москва' : 'Казань' }));
  }

  function seedPool() {
    seed('msk-lead', 'eng', 4, 1_900, 'engineering lead');
    seed('msk-junior', 'eng', 1, 1_800, 'junior developer');
    seed('msk-unknown', 'eng', null, 1_700, 'developer');
    seed('msk-sales', 'eng', 4, 1_600, 'sales engineer');
    seed('kzn-lead', 'eng', 4, 1_500, 'engineering lead');
    seed('msk-ops', 'ops', 4, 1_400, 'operations head');
    seed('msk-old', 'eng', 4, 10, 'engineering lead');
  }

  const query = () =>
    buildSemanticMatchQuery({
      functionCodes: ['eng', 'ops'],
      levelRank: 4,
      geography: { cityNames: ['Москва'], remote: false, remoteAreas: [] },
      window: { fromMs: 1_000, toMs: 2_000 },
      preferRemote: false,
      limit: 50,
    });

  const planOf = (sql: string) =>
    (database.prepare(`EXPLAIN QUERY PLAN ${sql}`).all() as { detail: string }[])
      .map((row) => row.detail)
      .join('\n');

  it('новая база получает только покрывающий индекс, без его повтора', () => {
    const names = database
      .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'vacancy_semantic'")
      .all()
      .map((row) => row.name);
    expect(names).toContain(SEMANTIC_COVER_INDEX);
    expect(names).not.toContain('vacancy_semantic_match');
  });

  it('ветка подбора читает уровень и название из индекса, а не из таблицы', () => {
    expect(planOf(query().sql)).toContain(`SEARCH s USING COVERING INDEX ${SEMANTIC_COVER_INDEX}`);
  });

  it('выборка hh по роли идёт по тому же индексу, без сортировки функции', () => {
    database.exec(MIGRATION_23 + VACANCY_POOL_TEXT_TABLE);
    const sample = storedHhSampleByRole('Технический директор', { fromMs: 1, toMs: 2 }, 5)!;
    expect(planOf(sample.sql)).toContain(`SEARCH s USING COVERING INDEX ${SEMANTIC_COVER_INDEX}`);
  });

  it('подбор отдаёт нужный уровень, город и окно дат', () => {
    seedPool();
    const { sql, params } = query();
    const ids = (database.prepare(sql).all(...params) as { payload: string }[]).map(
      (row) => (JSON.parse(row.payload) as { id: string }).id,
    );
    expect(ids).toEqual(['msk-lead', 'msk-unknown', 'msk-ops']);
  });
});
