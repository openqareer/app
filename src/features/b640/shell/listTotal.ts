import { useSyncExternalStore } from 'react';

interface SharedTotal {
  readonly note: (next: number | undefined) => void;
  readonly use: () => number | undefined;
}

/** Число, которое экран уже прочитал сам и отдаёт вкладке. */
function sharedTotal(): SharedTotal {
  let total: number | undefined;
  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const read = (): number | undefined => total;
  return {
    note: (next) => {
      total = next;
      listeners.forEach((listener) => listener());
    },
    // Третий аргумент нужен серверной отрисовке: без него она падает.
    use: () => useSyncExternalStore(subscribe, read, read),
  };
}

/** Размер подборки из первого чтения списка s07: своё тяжёлое чтение вкладке не нужно. */
const list = sharedTotal();
/** Сохранённые вакансии: закладка меняет число сразу, вкладка читает своё раз в минуту. */
const saved = sharedTotal();

export const noteListTotal = (next: number): void => list.note(next);
export const noteSavedTotal = (next: number): void => saved.note(next);

/** Оболочка закрылась: числа принадлежали прежнему входу. */
export const forgetTotals = (): void => {
  list.note(undefined);
  saved.note(undefined);
};

export const useListTotal = list.use;
export const useSavedTotal = saved.use;
