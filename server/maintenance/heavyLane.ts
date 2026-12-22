/**
 * B916: тяжёлые суточные задания читают диск по очереди. Прод 22.12: вместе они растягивались дольше
 * окна между выкатками (медиана 22 мин), и карта сайта, оценки и страны не завершались по двое суток.
 */

/** short укладывается в окно между выкатками, long — нет и поэтому идёт после всех коротких. */
export type HeavyKind = 'short' | 'long';

interface Waiting {
  readonly kind: HeavyKind;
  /** Сколько сроков прошло с последнего завершения. */
  readonly overdue: number;
  readonly start: () => Promise<void>;
}

let waiting: readonly Waiting[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let configured = false;
let open = false;
/** По одному заданию каждого вида: короткое не ждёт, пока кончится длинное. */
const busy = new Set<HeavyKind>();

const mostOverdue = (kind: HeavyKind): Waiting | undefined =>
  waiting.filter((job) => job.kind === kind).sort((a, b) => b.overdue - a.overdue)[0];

/** Длинное начинается, только когда коротких не осталось ни в очереди, ни в работе. */
function nextJob(): Waiting | undefined {
  if (busy.has('short')) return undefined;
  return mostOverdue('short') ?? (busy.has('long') ? undefined : mostOverdue('long'));
}

function startNext(): void {
  if (!open) return;
  const next = nextJob();
  if (!next) return;
  waiting = waiting.filter((job) => job !== next);
  busy.add(next.kind);
  void next.start().finally(() => {
    busy.delete(next.kind);
    startNext();
  });
  startNext();
}

/** Открывается не сразу: задания успевают встать, и первым идёт самое просроченное. */
export function openHeavyLane(afterMs = 2 * 60_000): void {
  configured = true;
  timer = setTimeout(() => {
    open = true;
    startNext();
  }, afterMs);
  timer.unref();
}

/** Без `openHeavyLane` (веб-сервер, тесты заданий) очереди нет. */
export function isHeavyLaneOn(): boolean {
  return configured;
}

export function runInHeavyLane(
  kind: HeavyKind,
  overdue: number,
  task: () => boolean | Promise<boolean>,
): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const start = async () => {
      try {
        resolve(await task());
      } catch (error: unknown) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    };
    waiting = [...waiting, { kind, overdue, start }];
    startNext();
  });
}

export function resetHeavyLaneForTest(): void {
  clearTimeout(timer);
  waiting = [];
  configured = false;
  open = false;
  busy.clear();
}
