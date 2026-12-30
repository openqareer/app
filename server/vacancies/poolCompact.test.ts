import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { takeStepTimes, watchSteps } from '../maintenance/stallSteps';
import { createWalPressure, resetWalPressureForTest } from '../maintenance/walPressure';
import { createPoolCompact, densePages, poolCompactMode } from './poolCompact';
import { BACKUP_CGROUP, schedulePoolCompact } from './poolCompactSchedule';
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

  it('процесс убит посреди порции: все строки читаются, проход идёт с того же места', async () => {
    const { db, path } = loosePool();
    const before = content(db);
    db.close();
    const script = join(dirs.at(-1)!, 'child.mjs');
    await build({
      entryPoints: [fileURLToPath(new URL('./poolCompact.crash.ts', import.meta.url))],
      bundle: true,
      platform: 'node',
      format: 'esm',
      outfile: script,
      logLevel: 'silent',
    });
    const child = spawnSync(process.execPath, [script, path], { encoding: 'utf8' });
    expect(child).toMatchObject({ signal: 'SIGKILL', stdout: 'spilled' });

    const again = new DatabaseSync(path);
    expect(content(again)).toBe(before);
    expect(number(again, 'SELECT count(*) FROM vacancy_pool WHERE rowid < 0')).toBe(0);
    const compact = createPoolCompact(again, 'on');
    expect(compact.state()).toMatchObject({ rows: 200, running: true });
    expect(compact.step(100).state.rows).toBe(300);
    expect(runToEnd(compact).rows).toBe(number(again, 'SELECT count(*) FROM vacancy_pool'));
    expect(content(again)).toBe(before);
    expect(again.prepare('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' });
    again.close();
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
    const { db, path } = loosePool();
    const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const backupCgroup = join(tmpdir(), `нет-копии-${process.pid}`);
    const stop = schedulePoolCompact(db, mode, log, waiting ? { waiting } : { backupCgroup });
    const named = (name: string) => log.info.mock.calls.filter(([, message]) => message === name);
    return { db, path, log, stop, named };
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

  it('порции идут под своим именем в разборе стоянок', async () => {
    const unwatch = watchSteps();
    const { db, stop } = setup('on', () => undefined);
    let clock = 0;
    const now = vi.spyOn(performance, 'now').mockImplementation(() => (clock += 5));
    await vi.advanceTimersByTimeAsync(5 * 60_000);
    const names = takeStepTimes().map((step) => step.name);
    now.mockRestore();
    unwatch();
    await stop();
    db.close();
    expect(names).toContain('runPoolCompact');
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

  const free = { waiting: () => undefined };
  const failing = (db: DatabaseSync, row = 5) =>
    db.exec(`CREATE TEMP TRIGGER spoil AFTER UPDATE ON main.vacancy_pool
      WHEN new.rowid = ${row} BEGIN SELECT RAISE(ABORT, 'секрет строки'); END`);

  it('полный диск: одна остановка с errcode и без текста ошибки, данные целы', async () => {
    const { db, log, stop } = setup('on', () => undefined);
    const before = content(db);
    // Самой порции новые страницы не нужны, место внутри неё занимает триггер.
    db.exec(`CREATE TABLE filler (b BLOB);
      CREATE TEMP TRIGGER grow AFTER UPDATE ON main.vacancy_pool WHEN new.rowid = 5
      BEGIN INSERT INTO filler VALUES (zeroblob(50000000)); END;
      PRAGMA max_page_count = ${number(db, 'PRAGMA page_count')};`);
    await vi.advanceTimersByTimeAsync(60 * 60_000);
    expect(log.error).toHaveBeenCalledTimes(1);
    expect(log.error).toHaveBeenCalledWith(
      {
        mode: 'on',
        reason: 'sqlite',
        errcode: 13,
        after: expect.any(Number),
        saved: expect.any(Boolean),
      },
      'pool-compact-stopped',
    );
    expect(content(db)).toBe(before);
    stop();
    db.close();
  });

  it('остановка переживает перезапуск, снимает её только запуск с off', async () => {
    const { db, log, stop } = setup('on', () => undefined);
    failing(db);
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(log.error).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(log.error.mock.calls)).not.toContain('секрет');
    stop();
    db.exec('DROP TRIGGER spoil');
    const changes = number(db, 'SELECT total_changes()');

    const again = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    schedulePoolCompact(db, 'on', again, free);
    await vi.advanceTimersByTimeAsync(60 * 60_000);
    expect(again.error).toHaveBeenCalledTimes(1);
    expect(again.error).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'sqlite', after: 0, saved: true }),
      'pool-compact-stopped',
    );
    expect(number(db, 'SELECT total_changes()')).toBe(changes);

    schedulePoolCompact(db, 'off', again, free);
    schedulePoolCompact(db, 'on', again, free);
    await vi.advanceTimersByTimeAsync(20 * 60_000);
    expect(again.info).toHaveBeenCalledWith(
      expect.objectContaining({ done: true }),
      'pool-compact-done',
    );
    db.close();
  });

  it('после падения службы стоит до запуска с off, затем продолжает с места (B995)', async () => {
    vi.useFakeTimers();
    const { db } = loosePool();
    // Порция записана, а службу никто не остановил: так выглядит падение.
    const { after } = createPoolCompact(db, 'on').step(100).state;
    const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const start = (mode: 'off' | 'on') => schedulePoolCompact(db, mode, log, free);
    for (const times of [1, 2]) {
      const stop = start('on');
      await vi.advanceTimersByTimeAsync(20 * 60_000);
      stop();
      expect(log.error).toHaveBeenCalledTimes(times);
      expect(log.error).toHaveBeenLastCalledWith(
        { mode: 'on', reason: 'crash', after, saved: true },
        'pool-compact-stopped',
      );
    }
    expect(createPoolCompact(db, 'on').state()).toMatchObject({ after, rows: 100 });
    start('off');
    start('on');
    await vi.advanceTimersByTimeAsync(20 * 60_000);
    expect(log.info).toHaveBeenLastCalledWith(
      expect.objectContaining({
        done: true,
        rows: number(db, 'SELECT count(*) FROM vacancy_pool'),
      }),
      'pool-compact-done',
    );
    expect(log.error).toHaveBeenCalledTimes(2);
    db.close();
  });

  it('обычная остановка службы посреди прохода — следующий запуск продолжает сам (B995)', async () => {
    const { db, log, stop } = setup('on', () => undefined);
    await vi.advanceTimersByTimeAsync(3 * 60_000 + 2_000);
    const { rows, done } = createPoolCompact(db, 'on').state();
    expect(rows).toBeGreaterThan(0);
    expect(done).toBe(false);
    await stop();
    expect(createPoolCompact(db, 'on').state()).not.toHaveProperty('running');
    schedulePoolCompact(db, 'on', log, free);
    await vi.advanceTimersByTimeAsync(20 * 60_000);
    expect(log.info).toHaveBeenLastCalledWith(
      expect.objectContaining({ done: true }),
      'pool-compact-done',
    );
    expect(log.error).not.toHaveBeenCalled();
    db.close();
  });

  it('место обхода после остановки и off прежнее', async () => {
    const { db, stop } = setup('on', () => undefined);
    failing(db, 400);
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    stop();
    const { after } = createPoolCompact(db, 'on').step(1).state;
    expect(after).toBeGreaterThan(0);
    schedulePoolCompact(db, 'off', { info: vi.fn(), warn: vi.fn(), error: vi.fn() });
    db.exec('DROP TRIGGER spoil');
    expect(createPoolCompact(db, 'on').step(1).state.after).toBeGreaterThan(after);
    db.close();
  });

  it('занятая база — порция повторяется, а не останавливается', async () => {
    const { db, path, log, stop } = setup('on', () => undefined);
    db.exec('PRAGMA busy_timeout = 0');
    const web = new DatabaseSync(path);
    web.exec('BEGIN IMMEDIATE');
    await vi.advanceTimersByTimeAsync(4 * 60_000);
    expect(log.error).not.toHaveBeenCalled();
    expect(log.info).toHaveBeenCalledWith({ mode: 'on', errcode: 5 }, 'pool-compact-busy');
    web.exec('ROLLBACK');
    web.close();
    await vi.advanceTimersByTimeAsync(20 * 60_000);
    expect(log.info).toHaveBeenCalledWith(
      expect.objectContaining({ done: true }),
      'pool-compact-done',
    );
    stop();
    db.close();
  });

  it('база занята при запуске — обслуживание стартует, уплотнение начнёт позже', async () => {
    vi.useFakeTimers();
    const { db, path } = loosePool();
    db.exec('PRAGMA busy_timeout = 0');
    const web = new DatabaseSync(path);
    web.exec('BEGIN IMMEDIATE');
    const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const stop = schedulePoolCompact(db, 'on', log, free);
    await vi.advanceTimersByTimeAsync(4 * 60_000);
    web.exec('ROLLBACK');
    web.close();
    await vi.advanceTimersByTimeAsync(20 * 60_000);
    expect(log.error).not.toHaveBeenCalled();
    expect(log.info).toHaveBeenCalledWith(
      expect.objectContaining({ done: true }),
      'pool-compact-done',
    );
    stop();
    db.close();
  });

  it('идёт копия базы — ждёт её конца при любом WAL', async () => {
    vi.useFakeTimers();
    const { db } = loosePool();
    const backupCgroup = join(dirs.at(-1)!, 'openqareer-db-backup.service');
    mkdirSync(backupCgroup);
    const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const stop = schedulePoolCompact(db, 'on', log, { backupCgroup });
    await vi.advanceTimersByTimeAsync(60 * 60_000);
    expect(log.info.mock.calls).toEqual([
      [expect.objectContaining({ mode: 'on', reason: 'backup' }), 'pool-compact-waiting'],
    ]);
    rmSync(backupCgroup, { recursive: true });
    await vi.advanceTimersByTimeAsync(20 * 60_000);
    expect(log.info).toHaveBeenCalledWith(
      expect.objectContaining({ done: true }),
      'pool-compact-done',
    );
    stop();
    db.close();
  });

  it('уступает нагрузке и называет в итоге, сколько простоял и почему', async () => {
    vi.useFakeTimers();
    const { db } = loosePool();
    const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    let reason: string | undefined = 'site';
    const backupCgroup = join(dirs.at(-1)!, 'нет-копии');
    const memory = { rssMb: 1_700, heapUsedMb: 700, outsideHeapMb: 900, availableMb: 3_500 };
    let now: typeof memory | undefined = memory;
    const load = () => reason;
    const stop = schedulePoolCompact(db, 'on', log, { backupCgroup, load, memory: () => now });
    await vi.advanceTimersByTimeAsync(5 * 60_000 - 1);
    expect(log.info.mock.calls).toEqual([
      [{ mode: 'on', reason: 'site', ...memory }, 'pool-compact-waiting'],
    ]);
    reason = undefined;
    now = undefined;
    await vi.advanceTimersByTimeAsync(20 * 60_000);
    expect(log.info.mock.calls[1]).toEqual([
      { mode: 'on', reason: 'site', pausedSec: 120, memoryUnread: true },
      'pool-compact-pause-over',
    ]);
    expect(log.info).toHaveBeenLastCalledWith(
      expect.objectContaining({ done: true, waitedSec: { site: 120 } }),
      'pool-compact-done',
    );
    stop();
    db.close();
  });

  it.each([
    ['deploy', 15],
    ['memory', 30],
  ])('пауза %s дольше %i минут — одно предупреждение за паузу', async (name, minutes) => {
    let reason: string | undefined = name;
    const { db, log, stop } = setup('on', () => reason);
    // Первая порция через три минуты; пауза ровно в предел ещё не долгая.
    await vi.advanceTimersByTimeAsync((3 + minutes) * 60_000);
    expect(log.warn).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(log.warn.mock.calls).toEqual([
      [
        expect.objectContaining({ mode: 'on', reason: name, pausedSec: minutes * 60 + 30 }),
        'pool-compact-pause-long',
      ],
    ]);
    reason = undefined;
    await vi.advanceTimersByTimeAsync(20 * 60_000);
    expect(log.info).toHaveBeenLastCalledWith(
      expect.objectContaining({ done: true }),
      'pool-compact-done',
    );
    stop();
    db.close();
  });

  it('обычная выкатка и долгая копия базы — без предупреждения', async () => {
    let reason: string | undefined = 'deploy';
    const { db, log, stop } = setup('on', () => reason);
    await vi.advanceTimersByTimeAsync(4 * 60_000 + 30_000);
    reason = 'backup';
    await vi.advanceTimersByTimeAsync(3 * 60 * 60_000);
    expect(log.warn).not.toHaveBeenCalled();
    stop();
    db.close();
  });

  it('служба копии называется так же, как в deploy', () => {
    expect(existsSync(join('deploy', basename(BACKUP_CGROUP)))).toBe(true);
  });
});
