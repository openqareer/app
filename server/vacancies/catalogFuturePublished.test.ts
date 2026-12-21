import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { healFuturePublished } from './catalogFuturePublished';

const NOW = Date.UTC(2026, 11, 21, 9);

function database(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE catalog_entries (cluster_id TEXT PRIMARY KEY, status TEXT NOT NULL,
    published_at TEXT NOT NULL, last_seen_at TEXT NOT NULL, published_ms INTEGER NOT NULL,
    last_seen_ms INTEGER NOT NULL) STRICT;
    CREATE INDEX catalog_entries_order ON catalog_entries(status, published_ms DESC);`);
  const put = db.prepare('INSERT INTO catalog_entries VALUES (?, ?, ?, ?, ?, ?)');
  const row = (id: string, status: string, published: number, seen: number) =>
    put.run(
      id,
      status,
      new Date(published).toISOString(),
      new Date(seen).toISOString(),
      published,
      seen,
    );
  row('future', 'active', Date.UTC(2027, 0, 8), Date.UTC(2026, 11, 17));
  row('future-seen-later', 'active', Date.UTC(2026, 11, 26), Date.UTC(2026, 11, 28));
  row('fresh', 'active', Date.UTC(2026, 11, 21, 8), Date.UTC(2026, 11, 21, 8));
  row('old', 'active', Date.UTC(2026, 10, 1), Date.UTC(2026, 11, 1));
  return db;
}

const published = (db: DatabaseSync, id: string) =>
  db
    .prepare(
      'SELECT published_ms AS ms, published_at AS at FROM catalog_entries WHERE cluster_id = ?',
    )
    .get(id) as { ms: number; at: string } | undefined;

describe('B889: дата публикации из будущего в готовых строках каталога', () => {
  it('поднимает строку не выше последнего наблюдения и не выше сейчас', () => {
    const db = database();
    expect(healFuturePublished(db, NOW)).toBe(2);
    expect(published(db, 'future')?.ms).toBe(Date.UTC(2026, 11, 17));
    expect(published(db, 'future')?.at).toBe('2026-12-17T00:00:00.000Z');
    expect(published(db, 'future-seen-later')?.ms).toBe(NOW);
  });

  it('прочие строки не трогает и второй проход ничего не меняет', () => {
    const db = database();
    healFuturePublished(db, NOW);
    expect(published(db, 'fresh')?.ms).toBe(Date.UTC(2026, 11, 21, 8));
    expect(published(db, 'old')?.ms).toBe(Date.UTC(2026, 10, 1));
    expect(healFuturePublished(db, NOW)).toBe(0);
  });
});
