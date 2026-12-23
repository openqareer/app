import { existsSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { openCollectorBuffer, type CollectorBuffer } from './collectorBuffer';
import type { BufferedResult } from './collectorResult';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';

const vacancy = (id: string) => ({ id, title: `Вакансия ${id}` }) as unknown as UnifiedVacancy;

const result = (sourceId: string, readAtMs: number, extra: Partial<BufferedResult> = {}) =>
  ({
    sourceId,
    readAtMs,
    kind: 'full',
    vacancies: [vacancy(`${sourceId}:1`)],
    ...extra,
  }) satisfies BufferedResult;

const log = () => ({ warn: vi.fn(), info: vi.fn() });
const opened: CollectorBuffer[] = [];
const freshPath = () => join(mkdtempSync(join(tmpdir(), 'oq-collector-')), 'collector.db');

function open(path = freshPath(), options: Record<string, unknown> = {}) {
  const buffer = openCollectorBuffer(path, { log: log(), ...options });
  if (!buffer) throw new Error('буфер не открылся');
  opened.push(buffer);
  return buffer;
}

afterEach(() => {
  for (const buffer of opened.splice(0)) buffer.close();
});

describe('collector.db', () => {
  it('отдаёт результаты в порядке записи, целыми, и удаляет только по команде', () => {
    const buffer = open();
    buffer.append(result('a', 1_000, { kind: 'partial' }));
    buffer.append(result('b', 2_000, { kind: 'error', error: 'HTTP 404', vacancies: [] }));

    const first = buffer.next()!;
    expect(first).toMatchObject({ sourceId: 'a', readAtMs: 1_000, kind: 'partial', attempts: 0 });
    expect(first.vacancies).toEqual([vacancy('a:1')]);
    expect(buffer.next()!.seq).toBe(first.seq);

    buffer.remove(first.seq);
    expect(buffer.next()).toMatchObject({ sourceId: 'b', kind: 'error', error: 'HTTP 404' });
  });

  it('источник занят, пока его результат лежит в буфере, и переживает переоткрытие', () => {
    const path = freshPath();
    const writer = open(path);
    const seq = writer.append(result('a', 1_000))!;
    const epoch = writer.epoch;
    writer.close();
    opened.pop();

    const reader = open(path);
    expect(reader.epoch).toBe(epoch);
    expect([...reader.busySources()]).toEqual(['a']);
    reader.remove(seq);
    expect(reader.busySources().size).toBe(0);
  });

  it('полный буфер не даёт начинать опрос, а начатое дописывает и ничего не удаляет', () => {
    const buffer = open(freshPath(), { limitBytes: 1 });
    expect(buffer.hasRoom()).toBe(true);
    buffer.append(result('a', 1_000));
    expect(buffer.hasRoom()).toBe(false);
    expect(buffer.append(result('b', 2_000))).toBeDefined();
    expect([...buffer.busySources()].sort()).toEqual(['a', 'b']);
  });

  it('после трёх неудач результат уходит в result_failed и не занимает источник', () => {
    const logger = log();
    const buffer = open(freshPath(), { log: logger });
    const seq = buffer.append(result('a', 1_000))!;

    expect(buffer.fail(seq, 'boom')).toBe('retry');
    expect(buffer.fail(seq, 'boom')).toBe('retry');
    expect(buffer.fail(seq, 'boom')).toBe('parked');

    expect(buffer.next()).toBeUndefined();
    expect(buffer.busySources().size).toBe(0);
    expect(buffer.parked()).toEqual([
      expect.objectContaining({ sourceId: 'a', readAtMs: 1_000, reason: 'boom' }),
    ]);
    expect(logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ sourceId: 'a', reason: 'boom' }),
      'collector-result-parked',
    );
  });

  it('result_failed ограничен по размеру: вытесняется самое старое, со строкой в журнале', () => {
    const logger = log();
    const buffer = open(freshPath(), { log: logger, parkedLimitBytes: 1 });
    for (const source of ['a', 'b']) {
      const seq = buffer.append(result(source, 1_000))!;
      for (let attempt = 0; attempt < 3; attempt += 1) buffer.fail(seq, 'boom');
    }
    expect(buffer.parked().map((item) => item.sourceId)).toEqual(['b']);
    expect(logger.warn).toHaveBeenCalledWith(
      expect.objectContaining({ sourceId: 'a' }),
      'collector-parked-evicted',
    );
  });

  it('повтор после исправления: новый номер, а перекрытое новым полным списком отброшено', () => {
    const buffer = open();
    for (const source of ['old', 'fresh']) {
      const seq = buffer.append(result(source, 1_000))!;
      for (let attempt = 0; attempt < 3; attempt += 1) buffer.fail(seq, 'boom');
    }
    const later = buffer.append(result('c', 3_000))!;

    expect(buffer.requeue((sourceId) => sourceId === 'old')).toEqual({ requeued: 1, dropped: 1 });
    expect(buffer.parked()).toEqual([]);
    buffer.remove(later);
    const again = buffer.next()!;
    expect(again).toMatchObject({ sourceId: 'fresh', attempts: 0 });
    expect(again.seq).toBeGreaterThan(later);
  });

  /** Отказ посреди переноса: триггер срывает второе действие пары. */
  const breakOn = (path: string, trigger: string) => {
    const raw = new DatabaseSync(path);
    raw.exec(trigger);
    raw.close();
  };
  const rows = (path: string) => {
    const raw = new DatabaseSync(path);
    const count = (table: string) =>
      (raw.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n;
    const counts = [count('result'), count('result_failed')];
    raw.close();
    return counts;
  };

  it('обрыв при переносе в result_failed не оставляет строку в обеих таблицах', () => {
    const path = freshPath();
    const buffer = open(path);
    const seq = buffer.append(result('a', 1_000))!;
    buffer.fail(seq, 'boom');
    buffer.fail(seq, 'boom');
    breakOn(
      path,
      "CREATE TRIGGER stop BEFORE DELETE ON result BEGIN SELECT RAISE(ABORT, 'обрыв'); END",
    );

    expect(() => buffer.fail(seq, 'boom')).toThrow(/обрыв/u);
    expect(rows(path)).toEqual([1, 0]);

    breakOn(path, 'DROP TRIGGER stop');
    expect(buffer.fail(seq, 'boom')).toBe('parked');
    expect(rows(path)).toEqual([0, 1]);
  });

  it('обрыв при повторе не даёт второй экземпляр', () => {
    const path = freshPath();
    const buffer = open(path);
    const seq = buffer.append(result('a', 1_000))!;
    for (let attempt = 0; attempt < 3; attempt += 1) buffer.fail(seq, 'boom');
    breakOn(
      path,
      "CREATE TRIGGER stop BEFORE DELETE ON result_failed BEGIN SELECT RAISE(ABORT, 'обрыв'); END",
    );

    expect(() => buffer.requeue(() => false)).toThrow(/обрыв/u);
    expect(rows(path)).toEqual([0, 1]);

    breakOn(path, 'DROP TRIGGER stop');
    expect(buffer.requeue(() => false)).toEqual({ requeued: 1, dropped: 0 });
    expect(rows(path)).toEqual([1, 0]);
  });

  it('содержимое — последняя колонка: подсчёт объёма не ходит по блобам', () => {
    const path = freshPath();
    open(path);
    const raw = new DatabaseSync(path);
    for (const table of ['result', 'result_failed']) {
      const columns = raw.prepare(`SELECT name FROM pragma_table_info(?)`).all(table);
      expect(columns.at(-1)).toEqual({ name: 'payload' });
    }
    raw.close();
  });

  it('нечитаемое содержимое строки уходит в result_failed и не стопорит очередь', () => {
    const path = freshPath();
    const buffer = open(path);
    buffer.append(result('a', 1_000));
    buffer.append(result('b', 2_000));
    const raw = new DatabaseSync(path);
    raw.prepare('UPDATE result SET payload = ? WHERE source_id = ?').run(Buffer.from('мусор'), 'a');
    raw.close();
    expect(buffer.next()).toMatchObject({ sourceId: 'b' });
    expect(buffer.parked()).toEqual([expect.objectContaining({ sourceId: 'a' })]);
  });

  it('испорченный файл переименовывается, не удаляется, а вызывающий пишет напрямую', () => {
    const path = freshPath();
    writeFileSync(path, 'это не база данных'.repeat(100));
    const logger = log();

    expect(openCollectorBuffer(path, { log: logger })).toBeUndefined();

    expect(existsSync(path)).toBe(false);
    const dir = join(path, '..');
    expect(readdirSync(dir).some((name) => name.startsWith('collector.db.corrupt-'))).toBe(true);
    expect(logger.warn).toHaveBeenCalledWith(expect.anything(), 'collector-buffer-unavailable');
  });

  it('не открылась — предупреждение и прямая запись', () => {
    const logger = log();
    const path = join(freshPath(), 'нет-такой-папки', 'collector.db');
    expect(openCollectorBuffer(path, { log: logger })).toBeUndefined();
    expect(logger.warn).toHaveBeenCalledWith(expect.anything(), 'collector-buffer-unavailable');
  });

  it('диск полон — append отдаёт undefined и не бросает', () => {
    const logger = log();
    const buffer = open(freshPath(), { log: logger, maxPages: 12 });
    const big = Array.from({ length: 4_000 }, (_, index) => vacancy(`${index}-${Math.random()}`));

    expect(buffer.append(result('a', 1_000, { vacancies: big }))).toBeUndefined();
    expect(logger.warn).toHaveBeenCalledWith(expect.anything(), 'collector-buffer-write-failed');
  });
});
