import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LONG_YIELDS_MS, openHeavyLane, resetHeavyLaneForTest, type HeavyKind } from './heavyLane';
import { schedulePersistedJob } from './persistedJobSchedule';
import { createWalPressure, resetWalPressureForTest } from './walPressure';

// B916: тяжёлые задания читают диск по очереди; вместе они растягивались дольше окна между выкатками.
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const stops: Array<() => void> = [];

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-22T10:00:00Z'));
});
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  resetHeavyLaneForTest();
  resetWalPressureForTest();
  vi.useRealTimers();
});

function freshDatabase(): DatabaseSync {
  const database = new DatabaseSync(':memory:');
  database.exec(
    'CREATE TABLE maintenance_job_runs (job TEXT PRIMARY KEY, finished_ms INTEGER NOT NULL)',
  );
  return database;
}

/** Одна жизнь процесса; та же база в следующем вызове — это перезапуск. */
function world(database = freshDatabase()) {
  const started: string[] = [];
  const release = new Map<string, (ok: boolean) => void>();
  const log = { info: vi.fn(), error: vi.fn() };
  const job = (name: string, heavy: HeavyKind | undefined, finishedHoursAgo?: number) => {
    if (finishedHoursAgo !== undefined) {
      database
        .prepare('INSERT OR REPLACE INTO maintenance_job_runs VALUES (?, ?)')
        .run(name, Date.now() - finishedHoursAgo * HOUR);
    }
    stops.push(
      schedulePersistedJob(database, log, {
        job: name,
        heavy,
        firstRunMs: MINUTE,
        intervalMs: 6 * HOUR,
        run: () => {
          started.push(name);
          return new Promise<boolean>((done) => release.set(name, done));
        },
      }),
    );
  };
  const finish = async (name: string, ok = true) => {
    release.get(name)?.(ok);
    await vi.advanceTimersByTimeAsync(0);
  };
  const finishedAt = (name: string) =>
    (
      database.prepare('SELECT finished_ms FROM maintenance_job_runs WHERE job = ?').get(name) as
        { finished_ms: number } | undefined
    )?.finished_ms;
  return { database, started, log, job, finish, finishedAt };
}

describe('очередь тяжёлых заданий', () => {
  it('B878: WAL выше предела — новое задание ждёт и стартует само, когда WAL сброшен', async () => {
    const wal = createWalPressure({ limitMb: 2_048, log: { info: vi.fn(), warn: vi.fn() } });
    openHeavyLane(2 * MINUTE);
    const w = world();
    w.job('landing', 'short', 37);
    wal.note(3_000);
    await vi.advanceTimersByTimeAsync(20 * MINUTE);
    expect(w.started).toEqual([]);
    wal.note(0);
    await vi.advanceTimersByTimeAsync(0);
    expect(w.started).toEqual(['landing']);
  });

  it('короткое обрывается перезапуском три раза подряд — длинное всё равно стартует', async () => {
    for (let restart = 0; restart < 3; restart += 1) {
      openHeavyLane(2 * MINUTE);
      const w = world();
      w.job('endless-short', 'short', 37);
      w.job('report', 'long', 90);

      await vi.advanceTimersByTimeAsync(2 * MINUTE);
      expect(w.started).toEqual(['endless-short']);
      await vi.advanceTimersByTimeAsync(LONG_YIELDS_MS - 1);
      expect(w.started).toEqual(['endless-short']);
      await vi.advanceTimersByTimeAsync(1);
      expect(w.started).toEqual(['endless-short', 'report']);

      for (const stop of stops.splice(0)) stop();
      resetHeavyLaneForTest();
    }
  });

  it('уступив раз, следующее длинное снова даёт коротким их срок', async () => {
    openHeavyLane(2 * MINUTE);
    const w = world();
    w.job('endless-short', 'short', 37);
    w.job('first-long', 'long', 90);
    w.job('second-long', 'long', 60);
    await vi.advanceTimersByTimeAsync(2 * MINUTE + LONG_YIELDS_MS);
    await w.finish('first-long');
    expect(w.started).toEqual(['endless-short', 'first-long']);

    await vi.advanceTimersByTimeAsync(LONG_YIELDS_MS);
    expect(w.started).toEqual(['endless-short', 'first-long', 'second-long']);
  });

  it('идут по очереди: сначала короткие по давности, потом длинные по давности', async () => {
    openHeavyLane(2 * MINUTE);
    const w = world();
    w.job('long-old', 'long', 90);
    w.job('short-new', 'short', 8);
    w.job('long-new', 'long', 60);
    w.job('short-old', 'short', 37);

    await vi.advanceTimersByTimeAsync(2 * MINUTE - 1);
    expect(w.started).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(w.started).toEqual(['short-old']);

    await w.finish('short-old');
    expect(w.started).toEqual(['short-old', 'short-new']);
    await w.finish('short-new');
    await w.finish('long-old');
    expect(w.started).toEqual(['short-old', 'short-new', 'long-old', 'long-new']);
  });

  it('короткое, ставшее в очередь во время длинного, его не ждёт; следующее длинное ждёт', async () => {
    openHeavyLane(2 * MINUTE);
    const w = world();
    w.job('long-running', 'long', 90);
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    w.job('short-later', 'short', 8);
    w.job('long-later', 'long', 60);

    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(w.started).toEqual(['long-running', 'short-later']);

    await w.finish('long-running');
    expect(w.started).toEqual(['long-running', 'short-later']);
    await w.finish('short-later');
    expect(w.started).toEqual(['long-running', 'short-later', 'long-later']);
  });

  it('зависшее задание по сроку отдаёт место: строка в журнале, следующее начинается', async () => {
    openHeavyLane(2 * MINUTE);
    const w = world();
    w.job('short-hung', 'short', 37);
    w.job('short-next', 'short', 8);

    await vi.advanceTimersByTimeAsync(2 * MINUTE + 45 * MINUTE - 1);
    expect(w.started).toEqual(['short-hung']);
    await vi.advanceTimersByTimeAsync(1);

    expect(w.started).toEqual(['short-hung', 'short-next']);
    expect(w.log.error).toHaveBeenCalledWith(
      { job: 'short-hung', limitMs: 45 * MINUTE },
      'heavy-job-timeout',
    );
  });

  it('поздний конец зависшего записывается, но чужое место не освобождает', async () => {
    openHeavyLane(2 * MINUTE);
    const w = world();
    w.job('long-hung', 'long', 90);
    w.job('long-next', 'long', 60);
    w.job('long-third', 'long', 30);
    await vi.advanceTimersByTimeAsync(2 * MINUTE + 3 * HOUR);
    expect(w.started).toEqual(['long-hung', 'long-next']);
    const before = w.finishedAt('long-hung');

    await w.finish('long-hung');

    expect(w.finishedAt('long-hung')).toBeGreaterThan(before ?? 0);
    expect(w.started).toEqual(['long-hung', 'long-next']);
    await w.finish('long-next');
    expect(w.started).toEqual(['long-hung', 'long-next', 'long-third']);
  });

  it('отметка о завершении ставится после прохода, отказ очередь не держит', async () => {
    openHeavyLane(2 * MINUTE);
    const w = world();
    w.job('first', 'short', 12);
    w.job('second', 'short', 8);
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    const before = w.finishedAt('first');

    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    expect(w.finishedAt('first')).toBe(before);
    await w.finish('first', false);

    expect(w.finishedAt('first')).toBe(before);
    expect(w.started).toEqual(['first', 'second']);
    await w.finish('second');
    expect(w.finishedAt('second')).toBe(Date.now());
  });

  it('пока задание ждёт или идёт, второй раз в очередь оно не встаёт', async () => {
    openHeavyLane(2 * MINUTE);
    const w = world();
    w.job('slow', 'short');
    await vi.advanceTimersByTimeAsync(14 * HOUR);

    await w.finish('slow');

    expect(w.started).toEqual(['slow']);
  });

  it('лёгкие задания очередь не ждут', async () => {
    openHeavyLane(2 * MINUTE);
    const w = world();
    w.job('heavy', 'short');
    w.job('light', undefined);

    await vi.advanceTimersByTimeAsync(MINUTE);

    expect(w.started).toEqual(['light']);
  });

  it('пишет в журнал, что задание пошло и сколько ждало', async () => {
    openHeavyLane(2 * MINUTE);
    const w = world();
    w.job('catalog', 'short', 37);
    await vi.advanceTimersByTimeAsync(2 * MINUTE);

    expect(w.log.info).toHaveBeenCalledWith(
      { job: 'catalog', waitedMs: MINUTE },
      'heavy-job-started',
    );
  });

  it('после остановки ждущее задание не запускается', async () => {
    openHeavyLane(2 * MINUTE);
    const w = world();
    w.job('stopped', 'short');
    await vi.advanceTimersByTimeAsync(MINUTE);
    for (const stop of stops.splice(0)) stop();

    await vi.advanceTimersByTimeAsync(HOUR);

    expect(w.started).toEqual([]);
  });

  const restart = () => {
    for (const stop of stops.splice(0)) stop();
    resetHeavyLaneForTest();
    vi.clearAllTimers(); // процесс умер: его сроки и отметки вместе с ним
    openHeavyLane(2 * MINUTE);
  };

  it('срок копится через перезапуски: незавершающееся короткое уступает остальным', async () => {
    const database = freshDatabase();
    // Три жизни процесса по 17 минут работы: всего 51 минута при сроке 45.
    for (let life = 0; life < 3; life += 1) {
      restart();
      const w = world(database);
      w.job('endless', 'short');
      w.job('sitemaps', 'short', 37);
      await vi.advanceTimersByTimeAsync((2 + 17) * MINUTE);
      expect(w.started).toEqual(['endless']);
    }

    restart();
    const w = world(database);
    w.job('endless', 'short');
    w.job('sitemaps', 'short', 37);
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    expect(w.started).toEqual(['sitemaps']);
    expect(w.log.error).toHaveBeenCalledWith(
      { job: 'endless', heldMs: 51 * MINUTE, limitMs: 45 * MINUTE },
      'heavy-job-over-limit',
    );
    await w.finish('sitemaps');
    expect(w.started).toEqual(['sitemaps', 'endless']);
  });

  it('удачный проход обнуляет накопленное время', async () => {
    openHeavyLane(2 * MINUTE);
    const w = world();
    w.job('slow', 'short');
    await vi.advanceTimersByTimeAsync((2 + 50) * MINUTE);
    await w.finish('slow');
    await vi.advanceTimersByTimeAsync(6 * HOUR);
    expect(w.started).toEqual(['slow', 'slow']);
    expect(w.log.error).not.toHaveBeenCalledWith(expect.anything(), 'heavy-job-over-limit');
  });
});
