import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyNext, type ApplyHandlers } from './collectorApply';
import { openCollectorBuffer, type CollectorBuffer } from './collectorBuffer';
import { collectorLedger } from './collectorLedger';
import type { BufferedResult } from './collectorResult';

const result = (sourceId: string, readAtMs: number, extra: Partial<BufferedResult> = {}) =>
  ({ sourceId, readAtMs, kind: 'full', vacancies: [], ...extra }) satisfies BufferedResult;

const closers: Array<() => void> = [];
afterEach(() => {
  for (const close of closers.splice(0)) close();
});

function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'oq-apply-'));
  const database = new DatabaseSync(join(dir, 'main.db'));
  const buffer = openCollectorBuffer(join(dir, 'collector.db'), {
    log: { warn: vi.fn(), info: vi.fn() },
  }) as CollectorBuffer;
  closers.push(
    () => buffer.close(),
    () => database.close(),
  );
  return { dir, database, buffer, ledger: collectorLedger(database) };
}

const handlers = (): ApplyHandlers & { replaced: string[]; committed: string[] } => {
  const replaced: string[] = [];
  const committed: string[] = [];
  return {
    replaced,
    committed,
    replaceSlice: (item) => void replaced.push(`${item.sourceId}@${item.readAtMs}`),
    commit: (item) => void committed.push(`${item.sourceId}@${item.readAtMs}`),
  };
};

describe('перенос из буфера в основную базу', () => {
  it('срез, затем счётчики и номер, потом строка буфера удалена', async () => {
    const { database, buffer, ledger } = setup();
    buffer.append(result('a', 1_000));
    const calls = handlers();

    expect(await applyNext({ database, buffer, ledger }, calls)).toBe('applied');
    expect(calls.committed).toEqual(['a@1000']);
    expect(buffer.next()).toBeUndefined();
    expect(await applyNext({ database, buffer, ledger }, calls)).toBe('idle');
  });

  it('уже применённый номер только удаляется', async () => {
    const { database, buffer, ledger } = setup();
    const seq = buffer.append(result('a', 1_000))!;
    ledger.markApplied(buffer.epoch, { ...result('a', 1_000), seq });
    const calls = handlers();

    expect(await applyNext({ database, buffer, ledger }, calls)).toBe('duplicate');
    expect(calls.replaced).toEqual([]);
    expect(buffer.next()).toBeUndefined();
  });

  it('новый файл буфера — новая эпоха: номера не путаются со старыми', async () => {
    const { database, buffer, ledger } = setup();
    ledger.markApplied('другая-эпоха', { ...result('a', 1), seq: 100 });
    buffer.append(result('b', 1_000));
    expect(await applyNext({ database, buffer, ledger }, handlers())).toBe('applied');
  });

  it.each(['full', 'partial'] as const)(
    'старое не перезаписывает новое, записанное напрямую (%s)',
    async (kind) => {
      const { database, buffer, ledger } = setup();
      buffer.append(result('a', 1_000, { kind }));
      ledger.markRead('a', 2_000, 'full');
      const calls = handlers();

      expect(await applyNext({ database, buffer, ledger }, calls)).toBe('stale');
      expect(calls.replaced).toEqual([]);
      expect(calls.committed).toEqual([]);
      expect(buffer.next()).toBeUndefined();
    },
  );

  it('неудачный опрос не делает устаревшим более ранний удачный результат', async () => {
    const { database, buffer, ledger } = setup();
    buffer.append(result('a', 1_000));
    ledger.markRead('a', 2_000, 'error');
    expect(ledger.isStale('a', 1_000)).toBe(false);
    expect(await applyNext({ database, buffer, ledger }, handlers())).toBe('applied');
  });

  it('повтор отложенного честно считает отброшенным то, что приём счёл бы устаревшим', () => {
    const { buffer, ledger } = setup();
    const seq = buffer.append(result('a', 1_000, { kind: 'partial' }))!;
    for (let attempt = 0; attempt < 3; attempt += 1) buffer.fail(seq, 'boom');
    ledger.markRead('a', 2_000, 'partial');

    expect(buffer.requeue(ledger.isStale)).toEqual({ requeued: 0, dropped: 1 });
    expect(buffer.next()).toBeUndefined();
  });

  it.each(['remove', 'fail', 'next'] as const)(
    'отказ самого буфера (%s) не роняет приём и просит паузу',
    async (method) => {
      const { database, buffer, ledger } = setup();
      buffer.append(result('a', 1_000));
      const broken = {
        ...buffer,
        [method]: () => {
          throw new Error('disk I/O error');
        },
      };
      const calls = handlers();
      if (method === 'fail')
        calls.commit = () => {
          throw new Error('boom');
        };

      expect(await applyNext({ database, buffer: broken, ledger }, calls)).toBe('busy');
      // Применённый, но не удалённый результат неудачей не считается.
      expect(buffer.next()).toMatchObject({ attempts: 0 });
    },
  );

  it('ошибка чтения меняет только счётчики', async () => {
    const { database, buffer, ledger } = setup();
    buffer.append(result('a', 1_000, { kind: 'error', error: 'HTTP 404' }));
    const calls = handlers();

    expect(await applyNext({ database, buffer, ledger }, calls)).toBe('applied');
    expect(calls.replaced).toEqual([]);
    expect(calls.committed).toEqual(['a@1000']);
  });

  it('сбой приёма откатывает транзакцию и оставляет результат в очереди', async () => {
    const { database, buffer, ledger } = setup();
    database.exec('CREATE TABLE polls (n INTEGER)');
    buffer.append(result('a', 1_000));
    const failing: ApplyHandlers = {
      replaceSlice: () => undefined,
      commit: () => {
        database.exec('INSERT INTO polls VALUES (1)');
        throw new Error('boom');
      },
    };

    expect(await applyNext({ database, buffer, ledger }, failing)).toBe('failed');
    expect(database.prepare('SELECT count(*) AS n FROM polls').get()).toEqual({ n: 0 });
    expect(buffer.next()).toMatchObject({ attempts: 1 });
  });

  it('занятая база — не неудача результата', async () => {
    const { database, buffer, ledger } = setup();
    buffer.append(result('a', 1_000));
    const busy: ApplyHandlers = {
      replaceSlice: () => {
        throw Object.assign(new Error('database is locked'), { errcode: 5 });
      },
      commit: () => undefined,
    };

    expect(await applyNext({ database, buffer, ledger }, busy)).toBe('busy');
    expect(buffer.next()).toMatchObject({ attempts: 0 });
  });

  it('обрыв процесса между срезом и «applied»: повтор не удваивает 404 и не даёт дублей', async () => {
    const { dir, database, buffer, ledger } = setup();
    database.exec(
      'CREATE TABLE pool (id TEXT PRIMARY KEY); CREATE TABLE source (id TEXT PRIMARY KEY, misses INTEGER)',
    );
    database.exec("INSERT INTO source VALUES ('a', 0)");
    buffer.append(result('a', 1_000, { vacancies: [{ id: 'v1' }] as never }));
    const script = join(dir, 'child.mjs');
    await build({
      entryPoints: [fileURLToPath(new URL('./collectorApply.crash.ts', import.meta.url))],
      bundle: true,
      platform: 'node',
      format: 'esm',
      outfile: script,
      logLevel: 'silent',
    });

    const child = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
    expect(child.signal).toBe('SIGKILL');
    expect(database.prepare('SELECT count(*) AS n FROM pool').get()).toEqual({ n: 1 });
    expect(database.prepare('SELECT misses FROM source').get()).toEqual({ misses: 0 });

    const after: ApplyHandlers = {
      replaceSlice: (item) => {
        for (const vacancy of item.vacancies)
          database.prepare('INSERT OR REPLACE INTO pool VALUES (?)').run(vacancy.id);
      },
      commit: () => void database.exec("UPDATE source SET misses = misses + 1 WHERE id = 'a'"),
    };
    expect(await applyNext({ database, buffer, ledger }, after)).toBe('applied');
    expect(await applyNext({ database, buffer, ledger }, after)).toBe('idle');
    expect(database.prepare('SELECT count(*) AS n FROM pool').get()).toEqual({ n: 1 });
    expect(database.prepare('SELECT misses FROM source').get()).toEqual({ misses: 1 });
  }, 60_000);
});
