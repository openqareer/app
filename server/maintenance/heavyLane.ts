/**
 * B916: тяжёлые суточные задания читают диск по очереди. Прод 22.12: вместе они растягивались дольше
 * окна между выкатками (медиана 22 мин), и карта сайта, оценки и страны не завершались по двое суток.
 */

import { onWalPressureReleased, walPressureHigh } from './walPressure';

/** short укладывается в окно между выкатками, long — нет и поэтому идёт после всех коротких. */
export type HeavyKind = 'short' | 'long';

/** С запасом над самым долгим проходом (прод 22.12: лендинг 17 мин, расчёт зарплат 79 мин). */
export const HEAVY_LIMIT_MS: Readonly<Record<HeavyKind, number>> = {
  short: 45 * 60_000,
  long: 3 * 60 * 60_000,
};

interface Waiting {
  readonly kind: HeavyKind;
  /** Сколько сроков прошло с последнего завершения. */
  readonly overdue: number;
  /** Сколько раз задание уже истратило свой срок и не закончилось (с перезапусками). */
  readonly spent: number;
  readonly start: () => Promise<void>;
  readonly timedOut: (limitMs: number) => void;
}

let waiting: readonly Waiting[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let configured = false;
let open = false;
/** По одному заданию каждого вида: короткое не ждёт, пока кончится длинное. */
const busy = new Set<HeavyKind>();
/**
 * B901: столько длинное ждёт идущее короткое. Короткое, не успевающее между перезапусками,
 * держало отчёт о рынке и зарплатные расчёты по двое суток (прод 22.12).
 */
export const LONG_YIELDS_MS = 5 * 60_000;
let yielding: ReturnType<typeof setTimeout> | undefined;
let yielded = false;

/** Истратившие срок идут после остальных; среди равных — самое просроченное. */
const mostOverdue = (kind: HeavyKind): Waiting | undefined =>
  waiting
    .filter((job) => job.kind === kind)
    .sort((a, b) => a.spent - b.spent || b.overdue - a.overdue)[0];

function stopYielding(): void {
  clearTimeout(yielding);
  yielding = undefined;
  yielded = false;
}

function yieldToShort(): undefined {
  yielding ??= setTimeout(() => {
    yielded = true;
    startNext();
  }, LONG_YIELDS_MS);
  yielding.unref();
}

/** Длинное уступает коротким, но идущее короткое ждёт не дольше `LONG_YIELDS_MS`. */
function nextJob(): Waiting | undefined {
  const short = busy.has('short') ? undefined : mostOverdue('short');
  if (short) return short;
  const long = busy.has('long') ? undefined : mostOverdue('long');
  if (!long) return undefined;
  if (busy.has('short') && !yielded) return yieldToShort();
  stopYielding();
  return long;
}

/** Место отдаётся один раз: по концу задания или по сроку. */
function takePlace(job: Waiting): () => void {
  let held = true;
  const release = () => {
    if (!held) return;
    held = false;
    clearTimeout(limit);
    busy.delete(job.kind);
    startNext();
  };
  const limitMs = HEAVY_LIMIT_MS[job.kind];
  // Зависшее не прерывается, но место отдаёт: остальные не ждут его до перезапуска.
  const limit = setTimeout(() => {
    job.timedOut(limitMs);
    release();
  }, limitMs);
  limit.unref();
  busy.add(job.kind);
  return release;
}

function startNext(): void {
  // B878: WAL выше предела — новое задание не начинает долгого чтения; идущее не прерывается.
  if (!open || walPressureHigh()) return;
  const next = nextJob();
  if (!next) return;
  waiting = waiting.filter((job) => job !== next);
  const release = takePlace(next);
  void next.start().finally(release);
  startNext();
}

/** Открывается не сразу: задания успевают встать, и первым идёт самое просроченное. */
export function openHeavyLane(afterMs = 2 * 60_000): void {
  configured = true;
  onWalPressureReleased(startNext);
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
  timedOut: (limitMs: number) => void = () => undefined,
  heldMs = 0,
): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const start = async () => {
      try {
        resolve(await task());
      } catch (error: unknown) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    };
    const spent = Math.floor(heldMs / HEAVY_LIMIT_MS[kind]);
    waiting = [...waiting, { kind, overdue, spent, start, timedOut }];
    startNext();
  });
}

export function resetHeavyLaneForTest(): void {
  clearTimeout(timer);
  stopYielding();
  waiting = [];
  configured = false;
  open = false;
  busy.clear();
}
