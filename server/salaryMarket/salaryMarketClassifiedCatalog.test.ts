import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { VACANCY_CATALOG_ENTRIES_TABLE, VACANCY_CLUSTERS_TABLE } from '../data/sqliteSchema';
import {
  prepareClassifiedSalaryCatalog,
  SALARY_CLASSIFIED_SQL,
} from './salaryMarketClassifiedCatalog';

/** Запросы, которые разбор каталога выполняет над основной базой. */
function sourceQueries(): { database: DatabaseSync; queries: string[] } {
  const database = new DatabaseSync(':memory:');
  database.exec(VACANCY_CLUSTERS_TABLE);
  database.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  const queries: string[] = [];
  const recording = {
    prepare: (sql: string) => {
      queries.push(sql);
      return database.prepare(sql);
    },
  } as unknown as DatabaseSync;
  const draft = new DatabaseSync(':memory:');
  draft.exec(SALARY_CLASSIFIED_SQL);
  prepareClassifiedSalaryCatalog(recording, draft, new Date('2026-12-23T00:30:00.000Z'));
  return { database, queries };
}

// B916: прод 23.12 — порция в 500 строк читалась 114 с вместо 0,1 с.
describe('разбор каталога для зарплатных снимков', () => {
  it('идёт по номеру вакансии и не перебирает всё окно на каждую порцию', () => {
    const { database, queries } = sourceQueries();

    const plan = database
      .prepare(`EXPLAIN QUERY PLAN ${queries[0]}`)
      .all('', 0, 1)
      .map((row) => String(row.detail));

    expect(plan[0]).toContain('(cluster_id>?)');
    expect(plan.join('\n')).not.toContain('TEMP B-TREE');
  });
});

/** Дата одна у всех: граница порции в 500 строк проходит посреди одинаковых дат. */
function catalogOfOneDate(now: Date): { database: DatabaseSync; expected: string[] } {
  const database = new DatabaseSync(':memory:');
  database.exec(VACANCY_CLUSTERS_TABLE);
  database.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  const insert = database.prepare(
    `INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company, is_remote, summary,
       skills_json, source_url, published_at, last_seen_at, source_count, status, published_ms,
       last_seen_ms) VALUES (?, ?, '', 'Developer', 'Acme', 0, '', '[]', '', '', '', 1, ?, ?, 0)`,
  );
  const add = (id: string, status: string, publishedMs: number) =>
    insert.run(id, `key-${id}`, status, publishedMs);
  const expected: string[] = [];
  const oldest = +now - 90 * 86_400_000;
  database.exec('BEGIN');
  // Порядок вставки обратный номерам: порядок обхода задаёт запрос, а не таблица.
  for (let i = 1_300; i > 0; i -= 1) {
    const id = `c${String(i).padStart(4, '0')}`;
    add(id, 'active', +now - 3_600_000);
    expected.push(id);
  }
  add('edge-newest', 'active', +now);
  add('edge-oldest', 'active', oldest);
  add('out-newer', 'active', +now + 1);
  add('out-older', 'active', oldest - 1);
  add('out-archived', 'archived', +now - 3_600_000);
  database.exec('COMMIT');
  return { database, expected: [...expected, 'edge-newest', 'edge-oldest'].sort() };
}

describe('порции разбора каталога', () => {
  it('берут каждую активную вакансию окна ровно один раз', () => {
    const now = new Date('2026-12-23T00:30:00.000Z');
    const { database, expected } = catalogOfOneDate(now);
    const draft = new DatabaseSync(':memory:');
    draft.exec(SALARY_CLASSIFIED_SQL);

    prepareClassifiedSalaryCatalog(database, draft, now);

    const taken = draft
      .prepare('SELECT cluster_id FROM salary_market_classified ORDER BY cluster_id')
      .all()
      .map((row) => String(row.cluster_id));
    expect(taken).toEqual(expected);
  });
});
