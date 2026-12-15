import { describe, expect, it } from 'vitest';
import type { LimitStore } from './limitStore';

const HOUR = 3_600_000;
const RULE = { max: 3, windowMs: HOUR };

type Case = (store: LimitStore) => Promise<void>;

const slidingWindow: Case = async (store) => {
  const t0 = 1_000_000;
  for (let i = 0; i < 3; i += 1) expect(await store.checkAndRecord(['a'], RULE, t0 + i)).toBeNull();
  expect(await store.checkAndRecord(['a'], RULE, t0 + 10)).toBe(3_600);
  expect(await store.checkAndRecord(['b'], RULE, t0 + 10)).toBeNull();
  expect(await store.checkAndRecord(['a'], RULE, t0 + HOUR + 1)).toBeNull();
};

const allOrNothing: Case = async (store) => {
  const t0 = 5_000_000;
  for (let i = 0; i < 3; i += 1) await store.checkAndRecord(['full'], RULE, t0);
  expect(await store.checkAndRecord(['free', 'full'], RULE, t0 + 1_000)).toBe(3_599);
  // «free» не записан: у него по-прежнему три свободных места.
  for (let i = 0; i < 3; i += 1) expect(await store.checkAndRecord(['free'], RULE, t0 + 2_000)).toBeNull();
};

const survivesReopen: Case = async (store) => {
  const t0 = 9_000_000;
  for (let i = 0; i < 3; i += 1) await store.checkAndRecord(['k'], RULE, t0);
  expect(await store.checkAndRecord(['k'], RULE, t0 + 5)).not.toBeNull();
};

const fixedWindow: Case = async (store) => {
  const t0 = 2_000_000;
  expect((await store.hit('r', 60_000, t0, 5)).count).toBe(1);
  expect((await store.hit('r', 60_000, t0 + 1_000, 5)).count).toBe(2);
  const third = await store.hit('r', 60_000, t0 + 2_000, 5);
  expect(third.count).toBe(3);
  expect(third.resetInMs).toBe(58_000);
  expect((await store.hit('r', 60_000, t0 + 60_001, 5)).count).toBe(1);
};

const cappedAboveMax: Case = async (store) => {
  const t0 = 3_000_000;
  const counts: number[] = [];
  for (let i = 0; i < 6; i += 1) counts.push((await store.hit('cap', 60_000, t0 + i, 2)).count);
  expect(counts).toEqual([1, 2, 3, 3, 3, 3]);
  expect((await store.hit('cap', 60_000, t0 + 60_001, 2)).count).toBe(1);
};

const concurrent: Case = async (store) => {
  const t0 = 7_000_000;
  const results = await Promise.all(
    Array.from({ length: 6 }, () => store.checkAndRecord(['race'], RULE, t0)),
  );
  expect(results.filter((r) => r === null)).toHaveLength(3);
};

const clears: Case = async (store) => {
  await store.checkAndRecord(['c'], { max: 1, windowMs: HOUR }, 1);
  await store.clear();
  expect(await store.checkAndRecord(['c'], { max: 1, windowMs: HOUR }, 2)).toBeNull();
};

const CASES: ReadonlyArray<readonly [string, Case]> = [
  ['скользящее окно: лимит, пауза, новое окно', slidingWindow],
  ['несколько ключей: всё или ничего', allOrNothing],
  ['после исчерпания новая запись отклоняется', survivesReopen],
  ['фиксированное окно считает и сбрасывается', fixedWindow],
  ['счётчик сверх лимита не растёт', cappedAboveMax],
  ['одновременные проверки не превышают лимит', concurrent],
  ['clear обнуляет', clears],
];

export function describeLimitStoreContract(name: string, open: () => Promise<LimitStore>): void {
  describe(`LimitStore: ${name}`, () => {
    for (const [title, run] of CASES) it(title, async () => run(await open()));
  });
}
