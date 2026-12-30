import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import {
  checkpointPassive,
  CLUSTER_SPLIT_LAG_WINDOWS,
  CLUSTER_SPLIT_RESUME_MS,
  readClusterSplitConfig,
  runClusterSplitDriver,
} from './clusterSplitDriver';
import type { ClusterSplitStepResult } from '../vacancies/clusterSplitStep';

const GIB = 1024 ** 3;

function stepResult(completed: boolean): ClusterSplitStepResult {
  return {
    stepId: completed ? null : 's',
    scanned: completed ? 0 : 200,
    split: 0,
    pieces: 0,
    skippedCandidateRef: 0,
    skippedIdTaken: 0,
    catalogMoved: 0,
    pages: { kept: 0, redirect: 0, gone: 0, unresolved: 0 },
    newPieceIds: [],
    completed,
    writeMs: completed ? 0 : 120,
  };
}

function probes(overrides: Partial<Parameters<typeof runClusterSplitDriver>[0]> = {}) {
  const log = { info: vi.fn(), warn: vi.fn() };
  const checkpoint = vi.fn();
  const sleep = vi.fn(async () => undefined);
  let calls = 0;
  const step = vi.fn(() => stepResult(++calls > 2));
  const dropClusterSnapshot = vi.fn();
  return {
    log,
    checkpoint,
    sleep,
    step,
    dropClusterSnapshot,
    options: {
      config: readClusterSplitConfig({ CLUSTER_SPLIT_ENABLED: '1' }),
      step,
      dropClusterSnapshot,
      checkpoint,
      sleep,
      log,
      lagP99Ms: () => 10,
      rssBytes: () => 100 * 1024 ** 2,
      walBytes: () => 0,
      isStopped: () => false,
      ...overrides,
    },
  };
}

describe('cluster split config (B752)', () => {
  it('is off by default with safe limits', () => {
    expect(readClusterSplitConfig({})).toEqual({
      enabled: false,
      pauseMs: 2_000,
      walLimitBytes: GIB,
      rssLimitBytes: 1.5 * GIB,
      lagResumeMs: CLUSTER_SPLIT_RESUME_MS,
    });
    expect(
      readClusterSplitConfig({ CLUSTER_SPLIT_RSS_LIMIT_BYTES: String(3 * GIB) }),
    ).toMatchObject({ rssLimitBytes: 3 * GIB });
    expect(readClusterSplitConfig({ CLUSTER_SPLIT_ENABLED: '1' })).toMatchObject({ enabled: true });
  });
});

describe('cluster split driver (B752)', () => {
  it('does nothing when the flag is off', async () => {
    const { options, step } = probes({ config: readClusterSplitConfig({}) });
    expect(await runClusterSplitDriver(options)).toEqual({ steps: 0, reason: 'disabled' });
    expect(step).not.toHaveBeenCalled();
  });

  it('the checkpoint does not wait for the write lock another connection holds', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'b752-')), 'wal.db');
    const writer = new DatabaseSync(path);
    writer.exec(
      'PRAGMA journal_mode = WAL; CREATE TABLE t (v); BEGIN IMMEDIATE; INSERT INTO t VALUES (1)',
    );
    const db = new DatabaseSync(path);
    db.exec('PRAGMA busy_timeout = 3000');
    const at = performance.now();
    checkpointPassive(db);
    expect(performance.now() - at).toBeLessThan(1_000);
    writer.exec('COMMIT');
    writer.close();
    db.close();
  });

  it('runs steps with a checkpoint and a pause each, until completed', async () => {
    const { options, checkpoint, sleep, step } = probes();
    expect(await runClusterSplitDriver(options)).toEqual({ steps: 3, reason: 'completed' });
    expect(checkpoint).toHaveBeenCalledTimes(4);
    expect(checkpoint.mock.invocationCallOrder[0]).toBeLessThan(step.mock.invocationCallOrder[0]!);
    expect(sleep).toHaveBeenCalledWith(2_000);
  });

  it('drops the engine cluster snapshot right after every step, before any pause', async () => {
    const order: string[] = [];
    const { options } = probes({
      step: vi.fn(() => {
        order.push('step');
        return stepResult(order.length > 4);
      }),
      dropClusterSnapshot: () => order.push('drop'),
      sleep: async () => {
        order.push('sleep');
      },
    });
    await runClusterSplitDriver(options);
    expect(order).toEqual(['step', 'drop', 'sleep', 'step', 'drop', 'sleep', 'step', 'drop']);
  });

  it.each([
    ['event_loop_lag', (high: () => boolean) => ({ lagP99Ms: () => (high() ? 250 : 10) })],
    ['rss', (high: () => boolean) => ({ rssBytes: () => (high() ? 1.6 * GIB : GIB) })],
    ['wal', (high: () => boolean) => ({ walBytes: () => (high() ? 2 * GIB : 0) })],
  ])('waits five minutes after %s and goes on to completed', async (reason, probe) => {
    // Перегрузка держится два шага подряд и проходит после второй паузы.
    let waits = 0;
    const sleep = vi.fn(async (ms: number) => {
      if (ms === CLUSTER_SPLIT_RESUME_MS) waits += 1;
    });
    let calls = 0;
    const { options, log } = probes({
      ...probe(() => waits < 2),
      sleep,
      step: vi.fn(() => stepResult(++calls > 3)),
    });
    expect(await runClusterSplitDriver(options)).toEqual({ steps: 4, reason: 'completed' });
    expect(CLUSTER_SPLIT_RESUME_MS).toBe(5 * 60_000);
    expect(waits).toBe(2);
    expect(log.warn).toHaveBeenCalledTimes(2);
    expect(log.warn).toHaveBeenCalledWith(
      expect.objectContaining({ reason, resumeInMs: CLUSTER_SPLIT_RESUME_MS }),
      'cluster_split_paused',
    );
  });

  it('a background stall in some windows does not pause: one quiet window is enough', async () => {
    // Чтения после шага отбрасываются; из окон паузы тихое — только последнее.
    let reads = 0;
    const { options, log } = probes({
      lagP99Ms: () => (++reads % (CLUSTER_SPLIT_LAG_WINDOWS + 1) === 0 ? 10 : 1_800),
    });
    expect(await runClusterSplitDriver(options)).toEqual({ steps: 3, reason: 'completed' });
    expect(log.warn).not.toHaveBeenCalled();
  });

  it('stops during the five minute wait when the process shuts down', async () => {
    let stopped = false;
    const { options, step } = probes({
      walBytes: () => 2 * GIB,
      sleep: async () => {
        stopped = true;
      },
      isStopped: () => stopped,
    });
    expect(await runClusterSplitDriver(options)).toEqual({ steps: 1, reason: 'stopped' });
    expect(step).toHaveBeenCalledTimes(1);
  });

  it('its own step blocking the loop (planning a large cluster) does not pause it', async () => {
    // Первое чтение после шага — задержка самого шага, второе — задержка за паузу.
    let reads = 0;
    const { options, log } = probes({ lagP99Ms: () => (++reads % 2 === 1 ? 7_800 : 10) });
    expect(await runClusterSplitDriver(options)).toEqual({ steps: 3, reason: 'completed' });
    expect(log.info).toHaveBeenCalledWith(
      { steps: 3, maxWriteMs: 120, pagesUnresolved: 0 },
      'cluster_split_completed',
    );
  });

  it('pauses when the step asks to stop', async () => {
    const { options } = probes({ step: () => ({ ...stepResult(false), stop: true }) });
    expect(await runClusterSplitDriver(options)).toEqual({ steps: 1, reason: 'step_stop' });
  });
});

describe('короткая пауза разбиения (B752)', () => {
  const MINUTE = 60_000;
  const busy = () =>
    Object.assign(new Error('database is locked'), { code: 'ERR_SQLITE_ERROR', errcode: 5 });
  const config = (resumeMs?: string) =>
    readClusterSplitConfig({ CLUSTER_SPLIT_ENABLED: '1', CLUSTER_SPLIT_RESUME_MS: resumeMs });
  /** Длинные паузы прогона: всё, что не пауза между шагами. */
  const rests = (sleep: ReturnType<typeof vi.fn>) =>
    sleep.mock.calls.map(([ms]) => ms as number).filter((ms) => ms !== 2_000);

  it.each([
    [undefined, 5 * MINUTE],
    ['60000', MINUTE],
    ['300000', 5 * MINUTE],
    ['59999', 5 * MINUTE],
    ['300001', 5 * MINUTE],
    ['0', 5 * MINUTE],
    ['быстро', 5 * MINUTE],
  ])('настройка %s даёт паузу %d мс', (value, expected) => {
    expect(config(value).lagResumeMs).toBe(expected);
  });

  it('без настройки после задержки ждёт пять минут, с настройкой — минуту', async () => {
    for (const [value, expected] of [
      [undefined, 5 * MINUTE],
      ['60000', MINUTE],
    ] as const) {
      const { options, sleep } = probes({ config: config(value), lagP99Ms: () => 250 });
      await runClusterSplitDriver(options);
      expect(rests(sleep)).toEqual([expected, expected]);
    }
  });

  it.each([
    ['wal', { walBytes: () => 2 * GIB }],
    ['rss', { rssBytes: () => 2 * GIB }],
  ])('%s ждёт пять минут и при короткой паузе', async (_reason, probe) => {
    const { options, sleep } = probes({ config: config('60000'), ...probe });
    await runClusterSplitDriver(options);
    expect(rests(sleep)).toEqual([5 * MINUTE, 5 * MINUTE]);
  });

  it('после отказа в записи продолжает и до конца процесса ждёт пять минут', async () => {
    let calls = 0;
    const { options, sleep, log } = probes({
      config: config('60000'),
      lagP99Ms: () => 250,
      step: vi.fn(() => {
        calls += 1;
        if (calls === 2) throw busy();
        return stepResult(calls > 4);
      }),
    });
    expect(await runClusterSplitDriver(options)).toEqual({ steps: 4, reason: 'completed' });
    expect(rests(sleep)).toEqual([MINUTE, 5 * MINUTE, 5 * MINUTE, 5 * MINUTE]);
    const slowed = log.warn.mock.calls.filter(([, message]) => message === 'cluster_split_slowed');
    expect(slowed).toEqual([
      [expect.objectContaining({ reason: 'write_refused' }), 'cluster_split_slowed'],
    ]);
  });

  it('отказ посреди шага ничего не пишет: тот же шаг после паузы проходит один раз', async () => {
    const path = join(mkdtempSync(join(tmpdir(), 'b752-')), 'split.db');
    const db = new DatabaseSync(path);
    db.exec(
      'PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 0; CREATE TABLE place (at INTEGER);' +
        'INSERT INTO place VALUES (0); CREATE TABLE pieces (at INTEGER)',
    );
    const writer = new DatabaseSync(path);
    const placeOf = () => (db.prepare('SELECT at FROM place').get() as { at: number }).at;
    const pieces = () =>
      db
        .prepare('SELECT at FROM pieces')
        .all()
        .map((row) => row.at);
    let attempts = 0;
    const step = vi.fn(() => {
      attempts += 1;
      if (attempts === 2) writer.exec('BEGIN IMMEDIATE');
      const at = placeOf();
      db.exec('BEGIN');
      try {
        db.prepare('INSERT INTO pieces VALUES (?)').run(at);
        db.prepare('UPDATE place SET at = at + 1').run();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
      return stepResult(at === 2);
    });
    const waits: unknown[] = [];
    const sleep = async (ms: number) => {
      if (ms !== 5 * MINUTE) return;
      waits.push({ place: placeOf(), pieces: pieces() });
      writer.exec('ROLLBACK');
    };
    const { options } = probes({ config: config('60000'), step, sleep });
    await runClusterSplitDriver(options);
    expect(waits).toEqual([{ place: 1, pieces: [0] }]);
    expect(pieces()).toEqual([0, 1, 2]);
    expect(attempts).toBe(4);
  });

  it('без настройки отказ в записи останавливает водителя, как прежде', async () => {
    const step = () => {
      throw busy();
    };
    await expect(runClusterSplitDriver(probes({ step }).options)).rejects.toThrow('locked');
  });

  it('другая ошибка останавливает водителя и при короткой паузе', async () => {
    const step = () => {
      throw new Error('disk I/O error');
    };
    const { options } = probes({ config: config('60000'), step });
    await expect(runClusterSplitDriver(options)).rejects.toThrow('disk I/O error');
  });

  it('шаг дольше 10 с возвращает пять минут, ровно 10 с — нет', async () => {
    for (const [stepMs, expected] of [
      [10_001, 5 * MINUTE],
      [10_000, MINUTE],
    ] as const) {
      let clock = 0;
      const base = probes({ config: config('60000'), lagP99Ms: () => 250 });
      const step = () => {
        clock += stepMs;
        return base.step();
      };
      await runClusterSplitDriver({ ...base.options, step, nowMs: () => clock });
      expect(rests(base.sleep)).toEqual([expected, expected]);
    }
  });

  it('пишет порции, медиану и p95 записи отрезка с прошлой паузы', async () => {
    const writes = [10, 30, 20, 700, 0];
    let calls = 0;
    const { options, log } = probes({
      step: vi.fn(() => ({ ...stepResult(calls === 4), writeMs: writes[calls++]! })),
      walBytes: () => (calls >= 3 ? 2 * GIB : 0),
    });
    await runClusterSplitDriver(options);
    const [first, second] = log.warn.mock.calls.map(([fields]) => fields);
    expect(first).toMatchObject({ segmentSteps: 3, writeMedianMs: 20, writeP95Ms: 30 });
    expect(second).toMatchObject({ segmentSteps: 1, writeMedianMs: 700, writeP95Ms: 700 });
  });
});
