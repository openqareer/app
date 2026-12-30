import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { platformOfSource, topPlatforms } from './pruneTally';
import { SqliteVacancyPoolStore, type PoolWriteEvent } from './sqliteVacancyPoolStore';

const directories: string[] = [];
const stores: SqliteVacancyPoolStore[] = [];
const databases: DatabaseSync[] = [];

afterEach(() => {
  databases.splice(0).forEach((database) => database.close());
  stores.splice(0).forEach((store) => store.close());
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

describe('pool-pruned называет причину и площадку', () => {
  it('отдельно считает неизвестный источник и строки-сироты', () => {
    const directory = mkdtempSync(join(tmpdir(), 'pool-prune-report-'));
    directories.push(directory);
    const path = join(directory, 'pool.db');
    const events: PoolWriteEvent[] = [];
    const store = new SqliteVacancyPoolStore({
      databasePath: path,
      onWrite: (event) => events.push(event),
    });
    stores.push(store);
    const seed = new DatabaseSync(path);
    databases.push(seed);
    const insert = seed.prepare(
      `INSERT INTO vacancy_pool (id, source_id, published_at, stored_at, payload)
       VALUES (?, 'ats-oracle-gone.example/cx', '2026-09-01T10:00:00.000Z', 0, '{}')`,
    );
    insert.run('a');
    insert.run('b');
    seed
      .prepare(
        `INSERT INTO vacancy_pool_index (id, source_id, published_ms, is_active, url, search_text, expired)
         VALUES ('orphan', 'board', 0, 1, '', '', 0)`,
      )
      .run();

    store.prune(['board']);

    const report = events.flatMap((event) => (event.kind === 'prune' ? [event] : [])).at(-1);
    expect(report?.reasons).toEqual({
      not_seen: 0,
      unknown_source: 2,
      source_state: 0,
      orphan_rows: 1,
    });
    expect(report?.platforms).toEqual({ 'ats-oracle': 2 });
    expect(report?.removed).toBe(3);
  });

  it('группирует доски по площадке', () => {
    expect(platformOfSource('ats-jobappnetwork-12939')).toBe('ats-jobappnetwork');
    expect(platformOfSource('src-fh-mycareersfuture')).toBe('src-fh-mycareersfuture');
  });

  it('оставляет двадцать крупнейших и остаток одной строкой', () => {
    const counts = new Map(Array.from({ length: 23 }, (_, index) => [`p${index}`, index + 1]));
    const top = topPlatforms(counts);
    expect(Object.keys(top)).toHaveLength(21);
    expect(top.p22).toBe(23);
    expect(top.other).toBe(1 + 2 + 3);
  });
});
