import type { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  scheduleCatalogTextRecords,
  type CardWriter,
  type TextRecordTally,
} from './catalogTextRecord';

/** Первая доля — через 90 с после запуска. */
const FIRST = 90_000;

const tally = (more: boolean): TextRecordTally => ({
  checked: 3,
  swept: 2,
  replaced: 0,
  dead: 0,
  replaceMs: 0,
  maxReplaceMs: 0,
  passFinished: false,
  more,
});

interface Script {
  readonly more?: () => boolean;
  readonly loopFree?: () => boolean;
  readonly walOpen?: () => boolean;
  readonly fail?: (slice: number) => boolean;
}

/** Ответы ворот по порядку; дальше — открыто. */
const gates =
  (...answers: boolean[]) =>
  () =>
    answers.shift() ?? true;

function schedule(script: Script = {}) {
  const slices: number[] = [];
  const lines: Record<string, unknown>[] = [];
  const stop = scheduleCatalogTextRecords(
    {} as DatabaseSync,
    {} as CardWriter,
    { info: (fields) => lines.push(fields), error: () => {} },
    {
      records: {
        step: () => {
          slices.push(Date.now() - FIRST);
          if (script.fail?.(slices.length)) throw new Error('база занята');
          return tally(script.more?.() ?? true);
        },
      },
      loopFree: script.loopFree ?? (() => true),
      walOpen: script.walOpen ?? (() => true),
    },
  );
  return { slices, lines, stop };
}

const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => vi.useFakeTimers({ now: 0 }));
afterEach(() => vi.useRealTimers());

describe('B891: за шаг круг делает несколько долей и между ними отдаёт цикл', () => {
  it('до шести долей с паузой 50 мс; следующий шаг — только после всех долей', async () => {
    const { slices, stop } = schedule();

    await pass(FIRST + 250 + 3_000);

    expect(slices).toEqual([0, 50, 100, 150, 200, 250, 3_250]);
    stop();
  });

  it('ворота цикла закрылись после второй доли — третьей нет', async () => {
    const { slices, stop } = schedule({ loopFree: gates(true, true, false) });

    await pass(FIRST + 100 + 2_999);
    expect(slices).toEqual([0, 50]);

    await pass(1);
    expect(slices).toEqual([0, 50, 3_100]);
    stop();
  });

  it('WAL вырос после второй доли — ждём минуту', async () => {
    const { slices, stop } = schedule({ walOpen: gates(true, true, false) });

    await pass(FIRST + 100 + 59_999);
    expect(slices).toEqual([0, 50]);

    await pass(1);
    expect(slices).toEqual([0, 50, 60_100]);
    stop();
  });

  it('очередь пуста и круг окончен — пустых долей нет', async () => {
    const { slices, stop } = schedule({ more: () => false });

    await pass(FIRST + 6_000);

    expect(slices).toEqual([0, 3_000, 6_000]);
    stop();
  });

  it('сбой доли кончает шаг: следующая через минуту, счёт долей сначала', async () => {
    const { slices, stop } = schedule({ fail: (slice) => slice === 2 });

    await pass(FIRST + 50 + 60_000 + 250);

    expect(slices).toEqual([0, 50, 60_050, 60_100, 60_150, 60_200, 60_250, 60_300]);
    stop();
  });

  it('остановка службы между долями: дальше ни одной, в журнале сделанное', async () => {
    const { slices, lines, stop } = schedule();
    await pass(FIRST + 50);

    stop();
    await pass(600_000);

    expect(slices).toEqual([0, 50]);
    expect(lines).toEqual([expect.objectContaining({ checked: 6, swept: 4, slices: 2 })]);
  });
});
