import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { VACANCY_CATALOG_ENTRIES_TABLE } from '../data/sqliteSchema';
import { forgetCatalogFirstSeen, prepareCatalogProjectionStatements } from './catalogEntryWriter';

/** B889: the facets row follows the card: written with it, dropped with it. */
function setup() {
  const db = new DatabaseSync(':memory:');
  db.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  db.exec(
    'CREATE TABLE IF NOT EXISTS vacancy_catalog_redirects (old_key TEXT, old_path TEXT, new_cluster_id TEXT, step_id TEXT)',
  );
  return { db, statements: prepareCatalogProjectionStatements(db) };
}

const values = (id: string, remote: 0 | 1, label: string | null) => [
  id,
  `key-${id}`,
  `/vacancies/job/${id}`,
  'T',
  'Co',
  null,
  remote,
  label,
  's',
  '[]',
  'u',
  null,
  '2026-12-20',
  '2026-12-20',
  1,
  'active',
  null,
  null,
  null,
  null,
  1,
  1,
];
const rows = (db: DatabaseSync) =>
  db
    .prepare(
      'SELECT cluster_id, work_format, salary_month_rub, salary_mid_rub FROM catalog_entry_facets ORDER BY cluster_id',
    )
    .all();

describe('catalog_entry_facets writes', () => {
  it('writes the row with the card and rewrites it when the card changes', () => {
    const { db, statements } = setup();
    statements.upsert.run(...values('a', 1, '100 000 ₽ в месяц'));
    expect(rows(db)).toEqual([
      { cluster_id: 'a', work_format: 'remote', salary_month_rub: 100_000, salary_mid_rub: null },
    ]);
    statements.upsert.run(...values('a', 0, null));
    expect(rows(db)).toEqual([{ cluster_id: 'a', work_format: 'unknown', salary_month_rub: null, salary_mid_rub: null }]);
  });

  it('drops the row on every path that removes the card', () => {
    const { db, statements } = setup();
    for (const id of ['a', 'b', 'c']) statements.upsert.run(...values(id, 0, null));
    statements.remove.run('a');
    forgetCatalogFirstSeen(db, 'b');
    expect(rows(db).map((row) => (row as { cluster_id: string }).cluster_id)).toEqual(['c']);
  });
});
