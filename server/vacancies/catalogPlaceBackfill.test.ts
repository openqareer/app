import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { runCatalogPlaceBackfillBatch } from './catalogPlaceBackfill';

function database(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE catalog_entries (cluster_id TEXT PRIMARY KEY, location TEXT, is_remote INTEGER NOT NULL, place_slug TEXT, place_label TEXT) STRICT;
    CREATE TABLE catalog_archive_cards (entry_key TEXT PRIMARY KEY, location TEXT, is_remote INTEGER NOT NULL, place_slug TEXT, place_label TEXT) STRICT, WITHOUT ROWID;`);
  const put = db.prepare('INSERT INTO catalog_entries VALUES (?, ?, 0, ?, ?)');
  put.run('a', 'Moscow, ID, United States', 'moscow', 'Moscow');
  put.run('b', 'Moscow, Russia', 'moscow', 'Moscow');
  put.run('c', 'Москва', 'moscow', 'Москва');
  put.run('d', 'Moscow, Idaho', 'moscow', 'Moscow');
  put.run('e', 'UNAVAILABLE, UNAVAILABLE, US', 'unavailable', 'UNAVAILABLE');
  db.prepare('INSERT INTO catalog_archive_cards VALUES (?, ?, 0, ?, ?)').run(
    'z',
    'Moscow, ID, United States',
    'moscow',
    'Moscow',
  );
  return db;
}

const places = (db: DatabaseSync, table: string) =>
  db
    .prepare(`SELECT place_slug AS slug FROM ${table} ORDER BY 1`)
    .all()
    .map((r) => (r as { slug: string | null }).slug);

describe('проход мест каталога по тёзкам', () => {
  it('переносит американский Moscow, российские строки не трогает, «UNAVAILABLE» снимает с раздела', () => {
    const db = database();
    let guard = 0;
    for (
      let result = runCatalogPlaceBackfillBatch(db, 2);
      !result.completed && guard < 20;
      guard += 1
    ) {
      result = runCatalogPlaceBackfillBatch(db, 2);
    }
    expect(places(db, 'catalog_entries')).toEqual([
      null,
      'moscow',
      'moscow',
      'moscow-id',
      'moscow-id',
    ]);
    expect(places(db, 'catalog_archive_cards')).toEqual(['moscow-id']);
    // после конца проход ничего не делает
    expect(runCatalogPlaceBackfillBatch(db, 2)).toEqual({
      scanned: 0,
      updated: 0,
      completed: true,
    });
  });
});
