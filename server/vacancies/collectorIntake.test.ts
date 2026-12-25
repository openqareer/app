import { mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { openCollectorBuffer, type CollectorBuffer } from './collectorBuffer';
import { openCollectorIntake, type CollectorIntake } from './collectorIntake';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const T0 = Date.parse('2026-12-23T10:00:00.000Z');

const source = (id: string, type = 'json_api'): VacancySourceConfig =>
  ({
    id,
    name: id,
    type,
    enabled: true,
    targetUrl: `https://${id}.example/jobs`,
    refreshIntervalMinutes: 60,
    itemsFoundTotal: 0,
    itemsActiveTotal: 0,
  }) as VacancySourceConfig;

function vacancy(sourceId: string, key: string): UnifiedVacancy {
  const url = `https://${sourceId}.example/jobs/${key}`;
  const at = new Date(T0).toISOString();
  return {
    id: `${sourceId}:${key}`,
    fingerprint: `${sourceId}:${key}`,
    title: `Backend Engineer ${key}`,
    company: `Firm ${key}Q`,
    description: 'Go, Kubernetes',
    requiredSkills: ['Go'],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId,
      externalId: key,
      sourceUrl: url,
      observedAt: at,
    },
    publishedAt: at,
    status: 'active',
  };
}

const closers: Array<() => void> = [];
afterEach(() => {
  for (const close of closers.splice(0).reverse()) close();
});

const directory = () => mkdtempSync(join(tmpdir(), 'oq-intake-'));

interface World {
  readonly dir: string;
  readonly pool: SqliteVacancyPoolStore;
  readonly engine: MultiSourceVacancyEngine;
  readonly intake: CollectorIntake | undefined;
  readonly fetcher: ReturnType<typeof vi.fn>;
  readonly log: { warn: ReturnType<typeof vi.fn>; info: ReturnType<typeof vi.fn> };
}

interface WorldOptions {
  readonly dir?: string;
  /** `none` — приёма нет вовсе: прежний путь. */
  readonly mode?: 'none' | 'on' | 'off';
  readonly sources?: VacancySourceConfig[];
  readonly keys?: string[];
  readonly now?: () => number;
  readonly switchedOff?: (sourceId: string) => boolean;
}

function world(options: WorldOptions = {}): World {
  const { mode = 'on', keys = ['a1', 'a2'], sources = [source('alpha')] } = options;
  const dir = options.dir ?? directory();
  const pool = new SqliteVacancyPoolStore({ databasePath: join(dir, 'main.db') });
  const log = { warn: vi.fn(), info: vi.fn() };
  const intake =
    mode === 'none'
      ? undefined
      : openCollectorIntake({
          database: pool.transactionDatabase(),
          path: join(dir, 'collector.db'),
          enabled: mode === 'on',
          log,
          ...(options.now ? { now: options.now } : {}),
        });
  const fetcher = vi.fn(async (item: VacancySourceConfig) =>
    keys.map((key) => vacancy(item.id, key)),
  );
  const engine = new MultiSourceVacancyEngine({
    sources: sources.map((item) => ({ ...item })),
    pool,
    fetcher,
    recluster: { mode: 'keyed', batchSize: 10 },
  });
  if (intake) {
    const { switchedOff } = options;
    engine.attachCollector({ queue: intake, ...(switchedOff ? { switchedOff } : {}) });
  }
  closers.push(() => {
    intake?.close();
    pool.close();
  });
  return { dir, pool, engine, intake, fetcher, log };
}

function snapshot({ dir }: World) {
  const database = new DatabaseSync(join(dir, 'main.db'), { readOnly: true });
  const rows = (sql: string) => database.prepare(sql).all();
  const result = {
    pool: rows('SELECT id, source_id, published_at, payload FROM vacancy_pool ORDER BY id'),
    clusters: rows('SELECT id FROM vacancy_clusters ORDER BY id'),
    state: rows(
      `SELECT source_id, last_sync_at, last_status, items_found_total, items_active_total,
              observations FROM vacancy_source_state ORDER BY source_id`,
    ),
  };
  database.close();
  return result;
}

const buffered = (dir: string): CollectorBuffer => {
  const buffer = openCollectorBuffer(join(dir, 'collector.db'), {
    log: { warn: vi.fn(), info: vi.fn() },
  }) as CollectorBuffer;
  closers.push(() => buffer.close());
  return buffer;
};

describe('приём через буфер', () => {
  it('до приёма пул пуст, источник занят; после — пул и состояние как при прямой записи', async () => {
    const direct = world({ mode: 'none' });
    await direct.engine.syncDue(T0);

    const on = world();
    await on.engine.syncDue(T0);
    expect(snapshot(on).pool).toEqual([]);
    expect(snapshot(on).state).toEqual([]);
    await on.engine.syncDue(T0 + 3 * 3_600_000);
    expect(on.fetcher).toHaveBeenCalledTimes(1);

    await on.intake!.drain(on.engine);
    expect(snapshot(on)).toEqual(snapshot(direct));
  });

  it('выключенный приём при пустом буфере не меняет прямой путь', async () => {
    const direct = world({ mode: 'none' });
    const off = world({ mode: 'off' });
    await direct.engine.syncDue(T0);
    await off.engine.syncDue(T0);
    expect(snapshot(off)).toEqual(snapshot(direct));
  });

  it('обрыв после записи среза, до счётчиков: повтор приводит к тому же', async () => {
    const direct = world({ mode: 'none' });
    await direct.engine.syncDue(T0);

    const first = world();
    await first.engine.syncDue(T0);
    await first.engine.prepareBuffered(buffered(first.dir).next()!);
    const second = world({ dir: first.dir });
    await second.intake!.drain(second.engine);

    expect(snapshot(second)).toEqual(snapshot(direct));
    expect(buffered(first.dir).next()).toBeUndefined();
  });

  it('«видели» и время опроса — по моменту чтения, а не приёма', async () => {
    const on = world();
    await on.engine.syncDue(T0);
    await on.intake!.drain(on.engine);
    const database = new DatabaseSync(join(on.dir, 'main.db'), { readOnly: true });
    const stored = database.prepare('SELECT DISTINCT stored_at FROM vacancy_pool').all();
    database.close();
    expect(stored).toEqual([{ stored_at: new Date(T0).toISOString() }]);
  });

  it('источник выключили, пока срез лежал в буфере: вакансии не пишутся', async () => {
    const on = world();
    await on.engine.syncDue(T0);
    on.engine.toggleSource('alpha', false);
    await on.intake!.drain(on.engine);
    expect(snapshot(on).pool).toEqual([]);
    expect(buffered(on.dir).next()).toBeUndefined();
  });

  it('администратор выключил источник: лежавший срез не пишется', async () => {
    const on = world();
    await on.engine.syncDue(T0);
    const after = world({ dir: on.dir, switchedOff: () => true });
    await after.intake!.drain(after.engine);
    expect(snapshot(after).pool).toEqual([]);
  });

  it('прямое чтение новее: лежавшее в буфере отбрасывается', async () => {
    const on = world();
    await on.engine.syncDue(T0);
    const fresh = world({ dir: on.dir, keys: ['b1'] });
    await fresh.engine.syncSource('alpha', undefined, T0 + 60_000);
    await fresh.intake!.drain(fresh.engine);
    expect(snapshot(fresh).pool.map((row) => (row as { id: string }).id)).toEqual(['alpha:b1']);
  });

  it('флаг сняли при непустом буфере: остаток принимается, новое пишется напрямую', async () => {
    const on = world();
    await on.engine.syncDue(T0);
    const off = world({ dir: on.dir, mode: 'off', sources: [source('beta')] });
    await off.engine.syncDue(T0);
    expect(snapshot(off).pool).toHaveLength(2);
    expect(buffered(on.dir).next()?.sourceId).toBe('alpha');
  });

  it('выдача hh идёт мимо буфера', async () => {
    const on = world({ sources: [source('hh', 'hh_search')] });
    await on.engine.syncDue(T0);
    expect(snapshot(on).pool).toHaveLength(2);
    expect(buffered(on.dir).next()).toBeUndefined();
  });
});

describe('перенос: порции, журнал, остановка', () => {
  const two = [source('alpha'), source('beta')];

  it('порция ограничена временем', async () => {
    const on = world({ sources: two });
    await on.engine.syncDue(T0);
    await on.intake!.drain(on.engine, 0);
    expect(buffered(on.dir).stats().depth).toBe(1);
  });

  it('в журнале глубина, возраст старейшего и скорость', async () => {
    const on = world({ sources: two, now: () => T0 + 120_000 });
    await on.engine.syncDue(T0);
    await on.intake!.drain(on.engine, 0);
    on.intake!.report();
    expect(on.log.info).toHaveBeenCalledWith(
      expect.objectContaining({ depth: 1, oldestAgeSec: 120, applied: 1 }),
      'collector-intake',
    );
    expect(on.intake!.oldestAgeSec()).toBe(120);
    await on.intake!.drain(on.engine);
    expect(on.intake!.oldestAgeSec()).toBe(0);
  });

  it('буфер не читается — возраст неизвестен, а не ноль', () => {
    const on = world();
    const file = new DatabaseSync(join(on.dir, 'collector.db'));
    file.exec('DROP TABLE result');
    file.close();
    expect(on.intake!.oldestAgeSec()).toBeUndefined();
  });

  it('старейший результат старше часа — предупреждение', async () => {
    const on = world({ now: () => T0 + 2 * 3_600_000 });
    await on.engine.syncDue(T0);
    on.intake!.report();
    expect(on.log.warn).toHaveBeenCalledWith(
      expect.objectContaining({ depth: 1 }),
      'collector-intake',
    );
  });

  it('остановка закрывает буфер; дальше он не пишется и не переносится', async () => {
    const on = world();
    on.intake!.start(on.engine);
    await on.intake!.stop();
    expect(
      on.intake!.append({ sourceId: 'alpha', readAtMs: T0, kind: 'full', vacancies: [] }),
    ).toBe(false);
    expect(on.intake!.hasRoom()).toBe(true);
    await on.intake!.drain(on.engine);
  });

  it('большой файл открывается без проверки на старте, проверка идёт после', async () => {
    const dir = directory();
    buffered(dir).close();
    closers.pop();
    const log = { warn: vi.fn(), info: vi.fn() };
    const buffer = openCollectorBuffer(join(dir, 'collector.db'), { log, checkNowBytes: 0 })!;
    closers.push(() => buffer.close());
    await expect(buffer.checked).resolves.toBe(true);
  });

  it('проверка после старта не прошла — следующий старт заменяет файл', () => {
    const dir = directory();
    buffered(dir).close();
    closers.pop();
    writeFileSync(join(dir, 'collector.db.bad'), '');
    buffered(dir);
    expect(readdirSync(dir).some((name) => name.startsWith('collector.db.corrupt-'))).toBe(true);
    expect(readdirSync(dir)).not.toContain('collector.db.bad');
  });
});

describe('отложенный результат и живучесть приёма', () => {
  const later = T0 + 60_000;

  it('после трёх неудач приёма источник ждёт паузу планировщика, вакансии не закрываются', async () => {
    const on = world({ now: () => T0 });
    on.pool.replaceSourceSlice('alpha', [vacancy('alpha', 'old')]);
    vi.spyOn(on.pool, 'replaceSourceSliceAsync').mockRejectedValue(new Error('boom'));
    await on.engine.syncDue(T0);
    await on.intake!.drain(on.engine);
    await on.engine.syncDue(later);
    expect(on.fetcher).toHaveBeenCalledTimes(1);
    expect(snapshot(on).pool).toHaveLength(1);
    expect(snapshot(on).state).toEqual([
      expect.objectContaining({ source_id: 'alpha', last_status: 'error' }),
    ]);
    expect(on.engine.getSource('alpha')?.lastErrorMessage).toBe('collector_result_parked');
  });

  it('нечитаемая строка тоже даёт источнику паузу', async () => {
    const on = world({ now: () => T0 });
    await on.engine.syncDue(T0);
    const database = new DatabaseSync(join(on.dir, 'collector.db'));
    database.prepare('UPDATE result SET payload = ?').run(Buffer.from('мусор'));
    database.close();
    await on.intake!.drain(on.engine);
    await on.engine.syncDue(later);
    expect(on.fetcher).toHaveBeenCalledTimes(1);
  });

  it('отказ такта вне переноса не останавливает приём', async () => {
    const on = world();
    let calls = 0;
    const target = {
      stopping: false,
      get clusterKeysReady(): boolean {
        calls += 1;
        if (calls === 1) throw new Error('boom');
        return false;
      },
      prepareBuffered: async () => undefined,
      noteParked: () => undefined,
    };
    vi.useFakeTimers();
    try {
      on.intake!.start(target);
      await vi.advanceTimersByTimeAsync(2_000);
      expect(calls).toBe(2);
      await on.intake!.stop();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('приём несколькими дорожками (B934, 24.12)', () => {
  interface Held {
    readonly sourceId: string;
    release(): void;
  }

  /** Приём с подставным движком: подготовка каждого результата ждёт `release`. */
  function lanes(sources: readonly string[], failOnce: readonly string[] = []) {
    const { pool, intake } = world();
    const held: Held[] = [];
    const committed: string[] = [];
    const failing = new Set(failOnce);
    const target = {
      stopping: false,
      clusterKeysReady: true,
      noteParked: () => undefined,
      prepareBuffered: async ({ sourceId }: { sourceId: string }) => {
        await new Promise<void>((release) => held.push({ sourceId, release }));
        if (failing.delete(sourceId)) throw new Error('boom');
        return { commit: () => committed.push(sourceId), finish: async () => undefined };
      },
    };
    sources.forEach((sourceId, n) =>
      intake!.append({ sourceId, readAtMs: T0 + n, kind: 'full', vacancies: [] }),
    );
    const turn = () => new Promise((resolve) => setImmediate(resolve));
    /** Отпускает подготовки по одной, начиная с последней начатой, пока приём не кончится. */
    const finish = async (drain: Promise<void>) => {
      let done = false;
      void drain.then(() => (done = true));
      for (let step = 0; step < 500 && !done; step += 1) {
        held.pop()?.release();
        await turn();
      }
      expect(done).toBe(true);
    };
    return { pool, intake: intake!, target, held, committed, turn, finish };
  }

  const names = Array.from({ length: 12 }, (_, n) => `s${String(n).padStart(2, '0')}`);

  it('готовит восемь площадок сразу, а фиксирует по порядку чтения', async () => {
    const run = lanes(names);
    const drain = run.intake.drain(run.target, 60_000);
    await run.turn();
    expect(run.held.map(({ sourceId }) => sourceId)).toEqual(names.slice(0, 8));

    await run.finish(drain);
    expect(run.committed).toEqual(names);
    expect(run.intake.busySources().size).toBe(0);
  });

  it('отказ подготовки не даёт зафиксировать следующие раньше повтора', async () => {
    const run = lanes(['a', 'b', 'c', 'd'], ['b']);
    await run.finish(run.intake.drain(run.target, 60_000));

    expect(run.committed).toEqual(['a', 'b', 'c', 'd']);
    expect(run.intake.busySources().size).toBe(0);
  });

  it('два результата одной площадки идут друг за другом', async () => {
    const run = lanes(['a', 'a']);
    const drain = run.intake.drain(run.target, 60_000);
    await run.turn();
    expect(run.held).toHaveLength(1);

    await run.finish(drain);
    expect(run.committed).toEqual(['a', 'a']);
  });
});
