import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createWalPressure, resetWalPressureForTest } from '../maintenance/walPressure';
import { createPoolCompact, densePages, poolCompactMode } from './poolCompact';
import { schedulePoolCompact } from './poolCompactSchedule';
import { VACANCY_POOL_TEXT_TABLE } from './poolText';

const dirs: string[] = [];
afterEach(() => {
  resetWalPressureForTest();
  vi.useRealTimers();
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const ROWS = 3_000;
const LONG = 1_800;
const SHORT = 900;

/** Псевдослучайный текст: длины строк разные, как на проде, прогон повторяем. */
const text = (seed: number, length: number): string =>
  String((seed * 7_919) % 1_000_003)
    .repeat(400)
    .slice(0, length + ((seed * 31) % 300));

/** Таблица прода после пережатия: строки укоротились, страницы остались полупустыми. */
function loosePool() {
  const dir = mkdtempSync(join(tmpdir(), 'pool-compact-'));
  dirs.push(dir);
  const path = join(dir, 'db.sqlite');
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode = WAL; PRAGMA synchronous = OFF;
    CREATE TABLE vacancy_pool (id TEXT PRIMARY KEY, source_id TEXT NOT NULL, published_at TEXT NOT NULL,
      stored_at TEXT NOT NULL, payload TEXT NOT NULL, expired_at TEXT) STRICT;
    CREATE INDEX vacancy_pool_source ON vacancy_pool(source_id);
    ${VACANCY_POOL_TEXT_TABLE}
    CREATE TABLE fired (n INTEGER NOT NULL); INSERT INTO fired VALUES (0);
    CREATE TRIGGER city AFTER UPDATE OF payload ON vacancy_pool BEGIN UPDATE fired SET n = n + 1; END;`);
  const insert = db.prepare('INSERT INTO vacancy_pool VALUES (?, ?, ?, ?, ?, ?)');
  const pack = db.prepare('INSERT INTO vacancy_pool_text VALUES (?, ?)');
  const shorten = db.prepare('UPDATE vacancy_pool SET payload = ? WHERE id = ?');
  db.exec('BEGIN');
  for (let i = 1; i <= ROWS; i += 1) {
    insert.run(
      `v${i}`,
      `s${(i * 13) % 97}`,
      '2026-12-01',
      '2026-12-02',
      text(i, LONG),
      i % 5 ? null : '2026-12-03',
    );
    pack.run(`v${i}`, Buffer.from(`pack-${i}`));
  }
  // Дыры в нумерации, как после чистки снятых.
  db.exec('DELETE FROM vacancy_pool WHERE rowid % 7 = 0');
  for (let i = 1; i <= ROWS; i += 1) shorten.run(text(i, SHORT), `v${i}`);
  db.exec('UPDATE fired SET n = 0; COMMIT');
  return { db, path };
}

const content = (db: DatabaseSync) =>
  JSON.stringify([
    db.prepare('SELECT rowid AS r, * FROM vacancy_pool ORDER BY rowid').all(),
    db.prepare('SELECT id, hex(pack) AS p FROM vacancy_pool_text ORDER BY id').all(),
  ]);
const number = (db: DatabaseSync, sql: string): number =>
  Number(Object.values(db.prepare(sql).get() as object)[0]);
const usedPages = (db: DatabaseSync): number =>
  number(db, 'PRAGMA page_count') - number(db, 'PRAGMA freelist_count');

function runToEnd(compact: ReturnType<typeof createPoolCompact>, rows = 50) {
  let result = compact.step(rows);
  while (!result.state.done) result = compact.step(rows);
  return result.state;
}

describe('уплотнение vacancy_pool (B878)', () => {
  it('страниц меньше, строки, rowid и тексты прежние, триггеры молчат', () => {
    const { db } = loosePool();
    const before = content(db);
    const pages = usedPages(db);
    const state = runToEnd(createPoolCompact(db, 'on'));
    expect(state.rows).toBe(number(db, 'SELECT count(*) FROM vacancy_pool'));
    expect(content(db)).toBe(before);
    expect(usedPages(db)).toBeLessThan(pages * 0.8);
    expect(number(db, 'SELECT n FROM fired')).toBe(0);
    expect(db.prepare('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' });
    db.close();
  });

  it('после перезапуска продолжает с места, законченный проход не повторяет', () => {
    const { db } = loosePool();
    const first = createPoolCompact(db, 'on').step(100).state;
    expect(first.rows).toBe(100);
    const second = createPoolCompact(db, 'on').step(100).state;
    expect(second.rows).toBe(200);
    expect(second.after).toBeGreaterThan(first.after);
    const done = runToEnd(createPoolCompact(db, 'on'));
    const changes = number(db, 'SELECT total_changes()');
    expect(createPoolCompact(db, 'on').step(100).state).toEqual(done);
    expect(number(db, 'SELECT total_changes()')).toBe(changes);
    db.close();
  });

  it('строка изменилась внутри порции — порция откатывается целиком, место не сдвигается', () => {
    const { db } = loosePool();
    const before = content(db);
    db.exec(`CREATE TEMP TRIGGER spoil AFTER UPDATE ON main.vacancy_pool
      WHEN new.rowid = 30 BEGIN UPDATE vacancy_pool SET source_id = 'x' WHERE rowid = 30; END`);
    const compact = createPoolCompact(db, 'on');
    expect(() => compact.step(50)).toThrow(/pool-compact-mismatch/);
    expect(content(db)).toBe(before);
    expect(number(db, 'SELECT count(*) FROM vacancy_pool WHERE rowid < 0')).toBe(0);
    db.exec('DROP TRIGGER spoil');
    expect(compact.step(50).state.rows).toBe(50);
    db.close();
  });

  it('чужой rowid не больше нуля — порция не начинается, данные целы', () => {
    const { db } = loosePool();
    db.exec(
      "INSERT INTO vacancy_pool (rowid, id, source_id, published_at, stored_at, payload) VALUES (-5, 'n', 's', 'a', 'b', 'c')",
    );
    const before = content(db);
    expect(() => createPoolCompact(db, 'on').step(50)).toThrow('pool-compact-rowid');
    expect(content(db)).toBe(before);
    expect(db.isTransaction).toBe(false);
    db.close();
  });

  it('ошибка SQLite с собственным откатом доходит до журнала как есть', () => {
    const { db } = loosePool();
    const before = content(db);
    db.exec(`CREATE TEMP TRIGGER full AFTER UPDATE ON main.vacancy_pool
      WHEN new.rowid = 30 BEGIN SELECT RAISE(ROLLBACK, 'disk is full'); END`);
    expect(() => createPoolCompact(db, 'on').step(50)).toThrow('disk is full');
    expect(content(db)).toBe(before);
    db.close();
  });

  it('другое соединение не видит перенос и пишет между порциями', () => {
    const { db, path } = loosePool();
    const web = new DatabaseSync(path);
    web.exec('PRAGMA busy_timeout = 1000');
    const compact = createPoolCompact(db, 'on');
    compact.step(200);
    web.prepare("UPDATE vacancy_pool SET payload = 'новое' WHERE id = 'v10'").run();
    web.prepare("INSERT INTO vacancy_pool VALUES ('new', 's1', 'a', 'b', 'c', NULL)").run();
    web.prepare("DELETE FROM vacancy_pool WHERE id = 'v900'").run();
    const before = content(web);
    runToEnd(compact, 200);
    expect(content(web)).toBe(before);
    web.close();
    db.close();
  });

  it('count ничего не переписывает и называет ожидаемый размер', () => {
    const { db } = loosePool();
    const before = content(db);
    const table = usedPages(db);
    const state = runToEnd(createPoolCompact(db, 'count'), 500);
    expect(content(db)).toBe(before);
    expect(usedPages(db)).toBeLessThanOrEqual(table + 2);
    // Запись потом начинает свой проход, а не считает его пройденным.
    runToEnd(createPoolCompact(db, 'on'));
    const real = number(db, "SELECT count(*) FROM dbstat WHERE name = 'vacancy_pool'");
    expect(state.densePages / real).toBeGreaterThan(0.85);
    expect(state.densePages / real).toBeLessThan(1.05);
    db.close();
  });

  it('densePages: строка не делится между страницами, длинная уходит в переполнение', () => {
    expect(densePages([1_300, 1_300, 1_300], 4_096)).toBe(1);
    expect(densePages([2_100, 2_100], 4_096)).toBe(2);
    expect(densePages([10_000], 4_096)).toBeGreaterThanOrEqual(3);
    expect(densePages([], 4_096)).toBe(0);
  });

  it('режим: только count и on, остальное выключено', () => {
    expect(poolCompactMode('on')).toBe('on');
    expect(poolCompactMode('count')).toBe('count');
    for (const value of [undefined, '', 'ON', 'off', '1'])
      expect(poolCompactMode(value)).toBe('off');
  });
});

describe('расписание уплотнения (B878)', () => {
  const setup = (mode: 'off' | 'count' | 'on', waiting?: () => string | undefined) => {
    vi.useFakeTimers();
    const { db } = loosePool();
    const log = { info: vi.fn(), error: vi.fn() };
    const stop = schedulePoolCompact(db, mode, log, waiting ? { waiting } : {});
    const named = (name: string) => log.info.mock.calls.filter(([, message]) => message === name);
    return { db, log, stop, named };
  };

  it('выключено — в базе ничего не появляется', async () => {
    const { db } = setup('off');
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(
      number(db, "SELECT count(*) FROM sqlite_master WHERE name = 'maintenance_cursors'"),
    ).toBe(0);
    db.close();
  });

  it('ждёт сброса WAL и сам продолжает; в конце пишет итог', async () => {
    const { db, stop, named } = setup('on');
    const wal = createWalPressure({ limitMb: 1_536, log: { info: vi.fn(), warn: vi.fn() } });
    wal.note(2_000);
    await vi.advanceTimersByTimeAsync(5 * 60_000);
    expect(named('pool-compact-waiting')[0]?.[0]).toMatchObject({ reason: 'wal' });
    expect(named('pool-compact-done')).toHaveLength(0);
    wal.note(0);
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(named('pool-compact-done')).toHaveLength(1);
    stop();
    db.close();
  });

  it('несовпавшая порция останавливает уплотнение до разбора', async () => {
    const { db, log, stop } = setup('on', () => undefined);
    db.exec(`CREATE TEMP TRIGGER spoil AFTER UPDATE ON main.vacancy_pool
      WHEN new.rowid = 5 BEGIN UPDATE vacancy_pool SET source_id = source_id || 'x' WHERE rowid = 5; END`);
    await vi.advanceTimersByTimeAsync(60 * 60_000);
    expect(log.error).toHaveBeenCalledTimes(1);
    expect(log.error).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'mismatch', after: 0 }),
      'pool-compact-stopped',
    );
    stop();
    db.close();
  });
});
