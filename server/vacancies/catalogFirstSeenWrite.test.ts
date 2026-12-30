import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { VACANCY_CATALOG_ENTRIES_TABLE } from '../data/sqliteSchema';
import { forgetCatalogFirstSeen, prepareCatalogProjectionStatements } from './catalogEntryWriter';

/** B890: a card gets its first-seen row once, when it first enters the catalog. */
function setup() {
  const db = new DatabaseSync(':memory:');
  db.exec(VACANCY_CATALOG_ENTRIES_TABLE);
  db.exec(`CREATE TABLE IF NOT EXISTS vacancy_catalog_redirects (old_key TEXT, old_path TEXT, new_cluster_id TEXT, step_id TEXT)`);
  return { db, statements: prepareCatalogProjectionStatements(db) };
}

const values = (id: string, title = 'T') => [
  id, `key-${id}`, `/vacancies/job/${id}`, title, 'Co', null, 0, null, 's', '[]', 'u', null,
  '2026-12-20', '2026-12-20', 1, 'active', null, null, null, null, 1, 1,
];
const rows = (db: DatabaseSync) =>
  db.prepare('SELECT cluster_id, first_seen_ms FROM catalog_first_seen ORDER BY cluster_id').all();

describe('catalog_first_seen writes', () => {
  it('records a new card once; a rewrite or re-projection keeps the first date', () => {
    const { db, statements } = setup();
    statements.upsert.run(...values('a'));
    const first = rows(db);
    expect(first).toHaveLength(1);
    db.prepare('UPDATE catalog_first_seen SET first_seen_ms = 5').run();
    statements.upsert.run(...values('a', 'changed'));
    expect(rows(db)).toEqual([{ cluster_id: 'a', first_seen_ms: 5 }]);
  });

  it('gives a card that was in the catalog before the table no row', () => {
    const { db, statements } = setup();
    db.prepare(
      `INSERT INTO catalog_entries (cluster_id, entry_key, path, title, company, is_remote, summary,
        skills_json, source_url, published_at, last_seen_at, source_count, status, published_ms, last_seen_ms)
       VALUES ('old', 'key-old', '/vacancies/job/old', 'T', 'Co', 0, 's', '[]', 'u', 'x', 'x', 1, 'active', 1, 1)`,
    ).run();
    statements.upsert.run(...values('old', 'again'));
    expect(rows(db)).toEqual([]);
  });

  it('drops the row with the card, so the table cannot outgrow the catalog', () => {
    const { db, statements } = setup();
    statements.upsert.run(...values('a'));
    statements.upsert.run(...values('b'));
    statements.remove.run('a');
    expect(rows(db).map((row) => (row as { cluster_id: string }).cluster_id)).toEqual(['b']);
  });
});

describe('removal paths outside the projection writer', () => {
  it('forgetCatalogFirstSeen drops the row of a removed card', () => {
    const { db, statements } = setup();
    statements.upsert.run(...values('a'));
    forgetCatalogFirstSeen(db, 'a');
    expect(rows(db)).toEqual([]);
  });

  it('every DELETE FROM catalog_entries outside the writer is followed by the first-seen delete', () => {
    const dir = join(import.meta.dirname);
    for (const file of ['sqliteVacancyPoolStore.ts', 'clusterSplitRevert.ts']) {
      const code = readFileSync(join(dir, file), 'utf8');
      const deletes = code.match(/DELETE FROM catalog_entries WHERE/gu)?.length ?? 0;
      const forgets = code.match(/forgetCatalogFirstSeen\(/gu)?.length ?? 0;
      expect(forgets, file).toBeGreaterThanOrEqual(deletes);
    }
  });
});
