import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  checkpointInWorker,
  checkpointOnThisThread,
  createWalCheckpointer,
} from './walCheckpointer';
import {
  createWalPressure,
  onWalPressureReleased,
  resetWalPressureForTest,
  walLimitMb,
  walPressureHigh,
} from './walPressure';

const log = { info: vi.fn(), warn: vi.fn() };
afterEach(() => {
  resetWalPressureForTest();
  vi.clearAllMocks();
});

describe('предел WAL (B878)', () => {
  it('выше предела обслуживание ждёт, продолжает только после сброса до половины', () => {
    const pressure = createWalPressure({ limitMb: 2_048, log });
    const released = vi.fn();
    onWalPressureReleased(released);
    expect(walPressureHigh()).toBe(false);
    pressure.note(2_048);
    expect(walPressureHigh()).toBe(false);
    pressure.note(2_049);
    expect(walPressureHigh()).toBe(true);
    pressure.note(1_500);
    expect(walPressureHigh()).toBe(true);
    expect(released).not.toHaveBeenCalled();
    pressure.note(1_024);
    expect(walPressureHigh()).toBe(false);
    expect(released).toHaveBeenCalledTimes(1);
  });

  it('неизвестный размер WAL паузу не снимает и не ставит', () => {
    const pressure = createWalPressure({ limitMb: 2_048, log });
    pressure.note(Number.NaN);
    expect(walPressureHigh()).toBe(false);
    pressure.note(3_000);
    pressure.note(Number.NaN);
    expect(walPressureHigh()).toBe(true);
  });

  it('пауза и её конец — по строке; затянувшаяся пауза напоминает о себе раз в 10 минут', () => {
    let now = 0;
    const pressure = createWalPressure({ limitMb: 2_048, log, now: () => now });
    pressure.note(3_000);
    pressure.note(3_000);
    expect(log.warn).toHaveBeenCalledTimes(1);
    now = 10 * 60_000;
    pressure.note(3_000);
    expect(log.warn).toHaveBeenCalledTimes(2);
    pressure.note(0);
    expect(log.info).toHaveBeenCalledWith({ walMb: 0, pausedMs: 600_000 }, 'wal-pressure-released');
  });

  it('предел 0 выключает паузу; непонятное значение — предел по умолчанию', () => {
    expect(walLimitMb(undefined)).toBe(1_536);
    expect(walLimitMb('1800')).toBe(1_800);
    expect(walLimitMb('1801')).toBe(1_536);
    expect(walLimitMb('много')).toBe(1_536);
    expect(walLimitMb('-5')).toBe(1_536);
    expect(walLimitMb('300')).toBe(1_536);
    expect(walLimitMb('0')).toBe(0);
    createWalPressure({ limitMb: 0, log }).note(9_000);
    expect(walPressureHigh()).toBe(false);
  });
});

describe('перекрывающиеся чтения на настоящей базе (B878)', () => {
  let dir = '';
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const LIMIT_MB = 4;
  const ROUNDS = 24;

  /**
   * Прод 23.12: новое чтение начинается раньше, чем кончилось прежнее, поэтому PASSIVE переносит
   * почти всё, а WAL не начинается заново. `held` — ждут ли обслуживание чтения и записи.
   */
  async function run(held: () => boolean): Promise<{ peakMb: number; webMs: number }> {
    dir = mkdtempSync(join(tmpdir(), 'wal-pressure-'));
    const path = join(dir, 'db.sqlite');
    const open = () => {
      const db = new DatabaseSync(path);
      db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
      return db;
    };
    const writer = open();
    writer.exec('CREATE TABLE t (id INTEGER PRIMARY KEY, v TEXT)');
    const web = open();
    const readers = [open(), open()] as const;
    const reading = [false, false];
    const begin = (i: 0 | 1) => {
      readers[i].exec('BEGIN');
      readers[i].prepare('SELECT count(*) FROM t').get();
      reading[i] = true;
    };
    const end = (i: 0 | 1) => {
      if (reading[i]) readers[i].exec('COMMIT');
      reading[i] = false;
    };
    const walMb = () => statSync(`${path}-wal`).size / 1_048_576;
    const pressure = createWalPressure({ limitMb: LIMIT_MB, log });
    const checkpointer = createWalCheckpointer({
      run: checkpointInWorker(path, 20),
      runHere: checkpointOnThisThread(path, 20),
      readWalMb: walMb,
      onWalMb: (mb) => pressure.note(mb),
      minWalMb: 0.1,
      hereFromMb: LIMIT_MB / 2,
      log,
    });
    const insert = writer.prepare('INSERT INTO t (v) VALUES (?)');
    const webInsert = web.prepare('INSERT INTO t (v) VALUES (?)');
    let peakMb = 0;
    let webMs = 0;
    begin(0);
    for (let round = 0; round < ROUNDS; round += 1) {
      const next = (round % 2 === 0 ? 1 : 0) as 0 | 1;
      if (!held()) begin(next);
      end(next === 0 ? 1 : 0);
      if (!held()) for (let i = 0; i < 100; i += 1) insert.run('x'.repeat(8_000));
      const at = performance.now();
      webInsert.run('отклик');
      webMs = Math.max(webMs, performance.now() - at);
      peakMb = Math.max(peakMb, walMb());
      await checkpointer.tick();
    }
    for (const db of [writer, web, ...readers]) db.close();
    return { peakMb, webMs };
  }

  it('без паузы WAL растёт всё время, с паузой держится у предела; веб-запись не ждёт', async () => {
    const free = await run(() => false);
    rmSync(dir, { recursive: true, force: true });
    resetWalPressureForTest();
    const paused = await run(walPressureHigh);
    expect(free.peakMb).toBeGreaterThan(LIMIT_MB * 3);
    expect(paused.peakMb).toBeLessThan(LIMIT_MB * 1.6);
    expect(paused.webMs).toBeLessThan(1_000);
  });
});
