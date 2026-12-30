import { nextTurn } from '../data/chunkedRows';

/** Столько обход держит поток подряд, потом пропускает другие шаги обслуживания. */
const SLICE_MS = 200;
/** Часы спрашиваются раз в столько элементов. */
const CHECK_EVERY = 256;

/** Один ограничитель на все проходы: короткие проходы подряд без него сложились бы в одну стоянку. */
export interface LoopSlices {
  /** Отдаёт поток, если кусок уже дольше предела. */
  rest(): Promise<void>;
  forEach<T>(items: readonly T[], visit: (item: T) => void): Promise<void>;
  filter<T>(items: readonly T[], keep: (item: T) => boolean): Promise<T[]>;
}

/**
 * B761: выбор волны проходит по 280 тыс. источников несколько раз и держал поток обслуживания
 * около четырёх секунд. Массив берётся снимком: между кусками набор источников может измениться.
 */
export function createLoopSlices(
  options: {
    readonly sliceMs?: number;
    readonly pause?: () => Promise<void>;
    readonly now?: () => number;
  } = {},
): LoopSlices {
  const { sliceMs = SLICE_MS, pause = nextTurn, now = () => performance.now() } = options;
  let startedAt = now();
  const rest = async (): Promise<void> => {
    if (now() - startedAt < sliceMs) return;
    await pause();
    startedAt = now();
  };
  const forEach = async <T>(items: readonly T[], visit: (item: T) => void): Promise<void> => {
    for (let from = 0; from < items.length; from += CHECK_EVERY) {
      for (const item of items.slice(from, from + CHECK_EVERY)) visit(item);
      if (now() - startedAt >= sliceMs) await rest();
    }
  };
  return {
    rest,
    forEach,
    async filter(items, keep) {
      const kept: (typeof items)[number][] = [];
      await forEach(items, (item) => {
        if (keep(item)) kept.push(item);
      });
      return kept;
    },
  };
}
