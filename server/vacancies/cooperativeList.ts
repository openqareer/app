/** Обходы большого реестра отрезками по времени: между ними цикл событий обслуживает остальных. */
import { performance } from 'node:perf_hooks';

const BUDGET_MS = 8;
/** Как часто внутри отрезка смотреть на часы. */
const CLOCK_EVERY = 16;
/** Сколько строк сортируется одним неделимым вызовом. */
const RUN = 500;

export function yieldTurn(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

interface TurnBudget {
  spent(): boolean;
  rest(): Promise<void>;
}

function turnBudget(): TurnBudget {
  let started = performance.now();
  return {
    spent: () => performance.now() - started >= BUDGET_MS,
    rest: async () => {
      await yieldTurn();
      started = performance.now();
    },
  };
}

export async function filterCooperatively<T>(
  items: readonly T[],
  keep: (item: T) => boolean,
): Promise<T[]> {
  const budget = turnBudget();
  const kept: T[] = [];
  for (let index = 0; index < items.length; index += 1) {
    if (index % CLOCK_EVERY === 0 && budget.spent()) await budget.rest();
    const item = items[index]!;
    if (keep(item)) kept.push(item);
  }
  return kept;
}

async function mergeRuns<T>(
  left: readonly T[],
  right: readonly T[],
  compare: (a: T, b: T) => number,
  budget: TurnBudget,
): Promise<T[]> {
  const merged: T[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length || j < right.length) {
    if (merged.length % CLOCK_EVERY === 0 && budget.spent()) await budget.rest();
    const takeLeft = j >= right.length || (i < left.length && compare(left[i]!, right[j]!) <= 0);
    merged.push(takeLeft ? left[i++]! : right[j++]!);
  }
  return merged;
}

/** Сортировка слиянием: цикл отдаётся по истечении отрезка времени. */
export async function sortCooperatively<T>(
  items: readonly T[],
  compare: (a: T, b: T) => number,
): Promise<T[]> {
  const budget = turnBudget();
  await budget.rest();
  let runs: T[][] = [];
  for (let start = 0; start < items.length; start += RUN) {
    if (budget.spent()) await budget.rest();
    runs.push(items.slice(start, start + RUN).sort(compare));
  }
  while (runs.length > 1) {
    const next: T[][] = [];
    for (let index = 0; index < runs.length; index += 2) {
      const right = runs[index + 1];
      next.push(right ? await mergeRuns(runs[index]!, right, compare, budget) : runs[index]!);
    }
    runs = next;
  }
  return runs[0] ?? [];
}
