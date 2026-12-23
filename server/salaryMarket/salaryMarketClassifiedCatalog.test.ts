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
