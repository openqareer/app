/** Обходы большого реестра порциями: между порциями цикл событий обслуживает остальных. */
const SLICE = 2_000;

export function yieldTurn(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

export async function filterCooperatively<T>(
  items: readonly T[],
  keep: (item: T) => boolean,
): Promise<T[]> {
  const kept: T[] = [];
  for (let index = 0; index < items.length; index += 1) {
    if (index > 0 && index % SLICE === 0) await yieldTurn();
    const item = items[index]!;
    if (keep(item)) kept.push(item);
  }
  return kept;
}

async function mergeRuns<T>(
  left: readonly T[],
  right: readonly T[],
  compare: (a: T, b: T) => number,
): Promise<T[]> {
  const merged: T[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length || j < right.length) {
    if (merged.length % SLICE === 0) await yieldTurn();
    const takeLeft = j >= right.length || (i < left.length && compare(left[i]!, right[j]!) <= 0);
    merged.push(takeLeft ? left[i++]! : right[j++]!);
  }
  return merged;
}

/** Сортировка слиянием: ни один синхронный отрезок не длиннее одной порции. */
export async function sortCooperatively<T>(
  items: readonly T[],
  compare: (a: T, b: T) => number,
): Promise<T[]> {
  let runs: T[][] = [];
  for (let start = 0; start < items.length; start += SLICE) {
    await yieldTurn();
    runs.push(items.slice(start, start + SLICE).sort(compare));
  }
  while (runs.length > 1) {
    const next: T[][] = [];
    for (let index = 0; index < runs.length; index += 2) {
      const right = runs[index + 1];
      next.push(right ? await mergeRuns(runs[index]!, right, compare) : runs[index]!);
    }
    runs = next;
  }
  return runs[0] ?? [];
}
