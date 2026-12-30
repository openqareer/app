import { isCancelled } from './build';
import type { PlatformPage } from './partitionReader';
import { isoSeconds, type TimeWindow } from './timeWindows';

/**
 * B886: свежее читается от последнего прочитанного времени изменения, а не «за два часа до
 * сейчас»: площадка публикует партиями с опозданием на часы. Выдача идёт от новых к старым,
 * поэтому недочитанное опросом — это хвост окна; он читается следующими опросами после новых.
 */
export interface FreshPlan<P, I> {
  part(window: TimeWindow): P;
  changedAt(item: I): number | undefined;
}

export interface FreshState {
  /** Самое позднее время изменения среди прочитанного. */
  readonly since?: number;
  /** Недочитанные окна, новые впереди. */
  readonly gaps: readonly TimeWindow[];
}

export interface FreshIo<P, I> {
  readPage(partition: P, page: number): Promise<PlatformPage<I>>;
  takePage(items: readonly I[]): Promise<boolean>;
  /** Есть ли в опросе место и время на ещё одну страницу свежего. */
  room(): boolean;
}

/** Запас назад от прочитанного: записи одной партии приходят не строго по порядку. */
const OVERLAP_MS = 10 * 60_000;
/** Первое чтение, когда прочитанного времени ещё нет. */
const LOOKBACK_MS = 2 * 24 * 60 * 60_000;
const MAX_GAPS = 20;

interface WindowRead {
  readonly newest?: number;
  readonly rest?: TimeWindow;
  readonly failed?: true;
}

/** Хвост окна: всё старше самого старого прочитанного. */
function tail(window: TimeWindow, oldest: number | undefined): TimeWindow | undefined {
  if (oldest === undefined) return window;
  // Не меньше секунды вперёд, даже если страница целиком изменена в один миг.
  const to = Math.min(oldest, Date.parse(window.to) - 1_000);
  return to > Date.parse(window.from) ? { from: window.from, to: isoSeconds(to) } : undefined;
}

async function readWindow<P, I>(
  plan: FreshPlan<P, I>,
  io: FreshIo<P, I>,
  window: TimeWindow,
): Promise<WindowRead> {
  const times: number[] = [];
  const read = (failed?: true): WindowRead => ({
    ...(times.length ? { newest: Math.max(...times) } : {}),
    rest: tail(window, times.length ? Math.min(...times) : undefined),
    ...(failed ? { failed } : {}),
  });
  try {
    for (let page = 0; io.room(); page += 1) {
      const result = await io.readPage(plan.part(window), page);
      if (!(await io.takePage(result.items))) break;
      times.push(...result.items.flatMap((item) => plan.changedAt(item) ?? []));
      if (!result.more) return { ...read(), rest: undefined };
    }
    return read();
  } catch (error) {
    if (isCancelled(error)) throw error;
    return read(true);
  }
}

/** Слишком длинный список хвостов: два самых старых объединяются. */
function bounded(gaps: readonly TimeWindow[]): readonly TimeWindow[] {
  if (gaps.length <= MAX_GAPS) return gaps;
  const [newer, older] = gaps.slice(-2) as [TimeWindow, TimeWindow];
  return bounded([...gaps.slice(0, -2), { from: older.from, to: newer.to }]);
}

export async function readFresh<P, I>(
  plan: FreshPlan<P, I>,
  io: FreshIo<P, I>,
  state: FreshState | undefined,
  nowMs: number,
): Promise<FreshState> {
  const known = state?.since;
  const from = known === undefined ? nowMs - LOOKBACK_MS : known - OVERLAP_MS;
  const head = { from: isoSeconds(from), to: isoSeconds(nowMs) };
  let since = known;
  let stopped = false;
  const gaps: TimeWindow[] = [];
  for (const [index, window] of [head, ...(state?.gaps ?? [])].entries()) {
    const read: WindowRead | undefined =
      stopped || !io.room() ? undefined : await readWindow(plan, io, window);
    const isHead = index === 0;
    if (read?.newest !== undefined) since = Math.max(since ?? 0, read.newest);
    // Новое окно без единой записи не хвост: следующее начнётся с того же времени.
    const rest = read ? (isHead && read.newest === undefined ? undefined : read.rest) : window;
    if (rest && !(isHead && !read)) gaps.push(rest);
    stopped ||= Boolean(read?.failed);
  }
  return { ...(since === undefined ? {} : { since }), gaps: bounded(gaps) };
}
