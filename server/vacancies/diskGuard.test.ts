import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import { freeSpaceCritical, freelistMb, hasRoomMb, HARD_FLOOR_MB, poolRoom } from './diskGuard';
import { SqliteVacancyPoolStore, TEXT_BACKFILL_MIN_ROOM_MB } from './sqliteVacancyPoolStore';

const disk = (diskFreeMb: number) => () => ({
  dbSizeMb: 1,
  walSizeMb: 0,
  diskFreeMb,
  diskFreePct: 50,
  diskLow: false,
});

/** База с `mb` мегабайтами свободных страниц внутри: заполнить и удалить. */
function databaseWithFreelist(mb: number): { database: DatabaseSync; path: string } {
  const dir = mkdtempSync(join(tmpdir(), 'oq-room-'));
  const path = join(dir, 'room.db');
  const database = new DatabaseSync(path);
  database.exec('CREATE TABLE t (id INTEGER PRIMARY KEY, body TEXT)');
  const insert = database.prepare('INSERT INTO t (body) VALUES (?)');
  for (let i = 0; i < mb; i += 1) insert.run('x'.repeat(1_048_576 - 100));
  database.exec('DELETE FROM t');
  return { database, path };
}

/** Соединение с заданным числом ГБ свободных страниц: вся его сторона — `location` и `prepare`. */
function fakeDatabase(path: string, freeGb: number): DatabaseSync {
  return {
    location: () => path,
    prepare: (sql: string) => ({
      get: () =>
        sql.includes('freelist') ? { freelist_count: freeGb * 262_144 } : { page_size: 4096 },
    }),
  } as unknown as DatabaseSync;
}

describe('B878 pool room: disk plus free pages inside the database', () => {
  it('reads the free pages of the database from the header', () => {
    const { database } = databaseWithFreelist(3);
    expect(freelistMb(database)).toBeGreaterThanOrEqual(2);
    database.close();
  });

  it('free pages inside the database lift a disk below 5 GB out of critical', () => {
    const database = fakeDatabase('/room/a.db', 5);
    expect(freeSpaceCritical(database, disk(4.5 * 1024), () => 0)).toBe(false);
    expect(poolRoom(database, disk(4.5 * 1024), () => 100_000)?.roomMb).toBe(9.5 * 1024);
  });

  it('room below 5 GB stays critical, as without free pages', () => {
    expect(freeSpaceCritical(fakeDatabase('/room/b.db', 0), disk(4.5 * 1024), () => 0)).toBe(true);
  });

  it('the disk alone never drops below the hard floor, whatever the free pages', () => {
    const database = fakeDatabase('/room/c.db', 50);
    expect(poolRoom(database, disk(HARD_FLOOR_MB - 1), () => 0)?.roomMb).toBeGreaterThan(50 * 1024);
    expect(freeSpaceCritical(database, disk(HARD_FLOOR_MB - 1), () => 0)).toBe(true);
    expect(freeSpaceCritical(fakeDatabase('/room/d.db', 50), disk(HARD_FLOOR_MB), () => 0)).toBe(
      false,
    );
  });

  it('the 12 GB threshold counts free pages and keeps the floor', () => {
    expect(hasRoomMb(fakeDatabase('/room/e.db', 2), 12 * 1024, disk(9 * 1024), () => 0)).toBe(
      false,
    );
    expect(hasRoomMb(fakeDatabase('/room/f.db', 3), 12 * 1024, disk(9 * 1024), () => 0)).toBe(true);
    expect(hasRoomMb(fakeDatabase('/room/g.db', 30), 12 * 1024, disk(2 * 1024), () => 0)).toBe(
      false,
    );
  });

  it('an unknown place or a closed database does not stop work', () => {
    expect(freeSpaceCritical(':memory:', disk(1))).toBe(false);
    expect(hasRoomMb(undefined, 12 * 1024)).toBe(true);
  });
});

describe('B908: загрузка текстов встаёт ниже 6 ГБ запаса, приём — ниже 5 ГБ', () => {
  const at = (path: string, diskGb: number, freelistGb = 0) => {
    const database = fakeDatabase(path, freelistGb);
    const read = disk(diskGb * 1024);
    return {
      texts: hasRoomMb(database, TEXT_BACKFILL_MIN_ROOM_MB, read, () => 0),
      intake: !freeSpaceCritical(database, read, () => 0),
    };
  };

  it.each([
    [6.1, { texts: true, intake: true }],
    [5.9, { texts: false, intake: true }],
    [4.9, { texts: false, intake: false }],
  ])('запас %s ГБ', (gb, expected) => {
    expect(at(`/b908/${gb}.db`, gb)).toEqual(expected);
  });

  it('диск меньше 4 ГБ при большом freelist — стоит всё', () => {
    expect(at('/b908/floor.db', 3.9, 50)).toEqual({ texts: false, intake: false });
  });
});

describe('B878 disk guard', () => {
  it('trips below 5 GB and rereads the disk once a minute', () => {
    const read = vi.fn(disk(9 * 1024));
    let now = 0;
    expect(freeSpaceCritical('/a', read, () => now)).toBe(false);
    read.mockImplementation(disk(4.5 * 1024));
    expect(freeSpaceCritical('/a', read, () => now)).toBe(false);
    now = 61_000;
    expect(freeSpaceCritical('/a', read, () => now)).toBe(true);
    expect(freeSpaceCritical(':memory:', read)).toBe(false);
  });

  it('refuses only unknown vacancies while the disk is full', () => {
    const dir = mkdtempSync(join(tmpdir(), 'oq-guard-'));
    let critical = false;
    const store = new SqliteVacancyPoolStore({
      databasePath: join(dir, 'pool.db'),
      diskCritical: () => critical,
    });
    const known = {
      id: 'alpha:1',
      title: 'Engineer',
      company: 'Acme',
      url: 'https://example.com/1',
      publishedAt: new Date().toISOString(),
      provenance: { sourceId: 'alpha', observedAt: new Date().toISOString() },
    };
    store.replaceSourceSlice('alpha', [known as never]);
    expect(store.refusedIntake([known, { ...known, id: 'alpha:2' }] as never).noRoom.size).toBe(0);
    critical = true;
    expect([...store.refusedIntake([known, { ...known, id: 'alpha:2' }] as never).noRoom]).toEqual([
      'alpha:2',
    ]);
    store.close();
    rmSync(dir, { recursive: true, force: true });
  });
});
