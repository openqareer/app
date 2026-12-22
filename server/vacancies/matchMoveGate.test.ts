import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { createPassCursor } from '../maintenance/passCursor';
import { freePageBytes, MATCH_MOVE_CURSOR, matchMoveHoldsFill } from './matchMoveGate';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const MINUTE = 60_000;
const GB = 1024 ** 3;
const open: DatabaseSync[] = [];
afterEach(() => open.splice(0).forEach((database) => database.close()));

function database(value?: unknown): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  open.push(db);
  if (value === undefined) return db;
  createPassCursor(db, {
    name: MATCH_MOVE_CURSOR,
    version: '1',
    accepts: (stored): stored is unknown => stored !== undefined,
  }).save(value);
  return db;
}
const little = () => GB / 10;

describe('B878: загрузка текстов ждёт перенос строк сведения', () => {
  it('ждёт, пока перенос идёт и свободных страниц меньше гигабайта', () => {
    const db = database({ done: false, id: 'a' });
    expect(matchMoveHoldsFill(db, Date.now(), little)).toBe(true);
    expect(matchMoveHoldsFill(db, Date.now(), () => GB)).toBe(false);
  });

  it('не ждёт без переноса, после него и когда его отметка старше 10 минут', () => {
    expect(matchMoveHoldsFill(database(), Date.now(), little)).toBe(false);
    expect(matchMoveHoldsFill(database({ done: true }), Date.now(), little)).toBe(false);
    const db = database({ done: false });
    expect(matchMoveHoldsFill(db, Date.now() + 9 * MINUTE, little)).toBe(true);
    expect(matchMoveHoldsFill(db, Date.now() + 11 * MINUTE, little)).toBe(false);
  });

  it('непонятное значение не останавливает загрузку', () => {
    expect(matchMoveHoldsFill(database('done'), Date.now(), little)).toBe(false);
    expect(matchMoveHoldsFill(database({ id: 'a' }), Date.now(), little)).toBe(false);
    const db = database({ done: false });
    db.exec("UPDATE maintenance_cursors SET value = '{'");
    expect(matchMoveHoldsFill(db, Date.now(), little)).toBe(false);
  });

  it('свободные страницы считаются по файлу базы', () => {
    const db = database();
    db.exec('CREATE TABLE big (body BLOB)');
    db.prepare('INSERT INTO big VALUES (zeroblob(?))').run(4 * 1024 * 1024);
    expect(freePageBytes(db)).toBe(0);
    db.exec('DROP TABLE big');
    expect(freePageBytes(db)).toBeGreaterThan(4 * 1024 * 1024 - 1);
  });

  it('хранилище закрывает ворота массовой загрузки и называет причину', () => {
    const directory = mkdtempSync(join(tmpdir(), 'match-move-'));
    const databasePath = join(directory, 'pool.db');
    const store = new SqliteVacancyPoolStore({ databasePath });
    const db = new DatabaseSync(databasePath);
    try {
      expect(store.textFillGateState()).toMatchObject({ wal: true, moving: false });
      const cursor = createPassCursor(db, {
        name: MATCH_MOVE_CURSOR,
        version: '1',
        accepts: (stored): stored is { done: boolean } => stored !== undefined,
      });
      cursor.save({ done: false });
      expect(store.textFillGateState()).toMatchObject({ open: false, moving: true });
      expect(store.hasRoomForTextBackfill()).toBe(false);
      cursor.save({ done: true });
      expect(store.textFillGateState()).toMatchObject({ moving: false });
    } finally {
      db.close();
      store.close();
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
