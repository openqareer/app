import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import type { FeedClient } from '../freehire/feedClient';
import type { JsonAdapterContext } from '../jsonVacancyRecord';
import { isCancelled } from './build';
import type { CursorStore, PlatformCursor } from './cursorStore';

/**
 * B886: чтение площадки целиком порциями. Площадка делится на части (отрезки времени, страны),
 * каждая читается постранично; опрос отдаёт не больше `maxItems` вакансий и запоминает место.
 * Чтение всегда частичное. Снятие — только по подтверждению: когда два полных обхода подряд не
 * видели запись (`dropObservedBefore` — начало предыдущего обхода). Обход с пропуском, усечённой
 * или не сошедшейся с числом площадки частью, пустой и обвалившийся снимать не вправе.
 */
export interface PlatformPage<I> {
  readonly items: readonly I[];
  /** Сколько записей в части по счёту площадки: по нему часть дробится и сверяется. */
  readonly total?: number;
  /** Строк пришло от площадки, если разбор отдал в `items` не все. */
  readonly received?: number;
  readonly more: boolean;
  /** Страница назвала вложенные части (индекс sitemap): они читаются вместо этой. */
  readonly children?: readonly unknown[];
}

export interface BuildEnv {
  readonly client: FeedClient;
  readonly context: JsonAdapterContext;
  readonly sourceId: string;
  readonly known: (externalId: string) => UnifiedVacancy | undefined;
  /** `false` — квота карточек этого опроса потрачена: вернуть `defer`. */
  takeDetail(): boolean;
  /** Карточка не открылась: вакансия идёт без полного текста. */
  detailFailed(): void;
}

export interface PlatformPlan<P, I> {
  /** Части нового обхода; вершина стека читается первой. */
  roots(nowMs: number): readonly P[];
  /** Части, которые читаются каждый опрос до продолжения обхода (свежее). */
  preamble?(nowMs: number): readonly P[];
  readPage(client: FeedClient, partition: P, page: number): Promise<PlatformPage<I>>;
  build(item: I, env: BuildEnv): Promise<UnifiedVacancy | 'defer' | undefined>;
  /** Номер записи у площадки — до разбора: сверх предела новые не берутся. */
  idOf(item: I): string;
  /** Больше записей в части площадка не отдаёт. */
  readonly maxPerPartition?: number;
  split?(partition: P): readonly P[] | undefined;
  /** Половины вместе дают ту же выдачу (отрезки времени), а не выборку из неё (профессии). */
  readonly losslessSplit?: boolean;
  /** `false` — обход не снимает ничего: закрытие подтверждает только страница вакансии. */
  readonly dropsByWalk?: boolean;
  /**
   * Потолок делится поровну между корневыми частями, из каждой берутся самые свежие; дальше
   * её доли часть не листается. Только вместе с `dropsByWalk: false`.
   */
  readonly newestPerRoot?: boolean;
  readonly maxPages: number;
  readonly pageDelayMs: number;
}

export interface ReaderLimits {
  readonly maxItems: number;
  readonly maxReadMs: number;
  readonly maxDetails: number;
  /** Карточек площадки в пуле всего: сверх этого новые не берутся, взятые обновляются. */
  readonly cap: number;
}

export const DEFAULT_LIMITS: ReaderLimits = {
  maxItems: 3_000,
  maxReadMs: 6 * 60_000,
  maxDetails: 300,
  cap: 100_000,
};

/** После стольких неудач на одном месте часть пропускается, а обход перестаёт снимать записи. */
const MAX_FAILURES = 5;
/** Обход, не двигавшийся дольше, не считается продолженным: снимать по нему нельзя. */
const STALE_CURSOR_MS = 3 * 24 * 60 * 60_000;
/** Обход, увидевший меньше этой доли прошлого, не считается подтверждением. */
const COLLAPSE_SHARE = 0.8;

/**
 * Место обхода пишется в начале следующего опроса: остановка процесса между чтением и записью
 * вакансий перечитывает порцию, а не пропускает её.
 */
const unsaved = new WeakMap<CursorStore, Map<string, PlatformCursor>>();

export interface PortionResult {
  readonly vacancies: readonly UnifiedVacancy[];
  readonly partial: true;
  readonly dropObservedBefore?: string;
  /** Вызывается после записи улова. */
  readonly commit?: () => void;
}

export interface PortionInput<P, I> {
  readonly plan: PlatformPlan<P, I>;
  readonly store: CursorStore;
  readonly client: FeedClient;
  readonly context: JsonAdapterContext;
  readonly sourceId: string;
  readonly getKnownVacancy?: (id: string) => UnifiedVacancy | undefined;
  readonly limits: ReaderLimits;
  /** Сколько карточек этой площадки уже в пуле. */
  readonly held?: number;
  readonly now?: () => number;
}

function freshCursor<P>(
  roots: readonly P[],
  startedAt: string,
  previous: PlatformCursor | undefined,
): PlatformCursor<P> {
  return {
    stack: roots,
    page: 0,
    cycleStartedAt: startedAt,
    ...(previous?.previousCycleStartedAt
      ? { previousCycleStartedAt: previous.previousCycleStartedAt }
      : {}),
    ...(previous?.baseline === undefined ? {} : { baseline: previous.baseline }),
    dirty: false,
    seen: 0,
    failures: 0,
  };
}

interface Session<P, I> {
  readonly plan: PlatformPlan<P, I>;
  readonly limits: ReaderLimits;
  /** Доля потолка на корневую часть (план с `newestPerRoot`). */
  readonly share: number;
  readonly out: Map<string, UnifiedVacancy>;
  readPage(partition: P, page: number): Promise<PlatformPage<I>>;
  /** `false` — часть страницы отложена: эта же страница читается в следующий опрос. */
  takePage(items: readonly I[]): Promise<boolean>;
  detailFailures(): number;
  /** Новую карточку не взяли из-за потолка: обход неполный. */
  capped(): boolean;
  /** Сколько карточек площадки уже взято, вместе с этой порцией. */
  taken(): number;
}

function openSession<P, I>(input: PortionInput<P, I>): Session<P, I> {
  const { plan, client, context, sourceId, limits } = input;
  const out = new Map<string, UnifiedVacancy>();
  let details = 0;
  let requests = 0;
  let added = 0;
  let failed = 0;
  let capped = false;
  const env: BuildEnv = {
    client,
    context,
    sourceId,
    known: (externalId) => input.getKnownVacancy?.(`${sourceId}:${externalId}`),
    takeDetail: () => (details < limits.maxDetails ? (details += 1) > 0 : false),
    detailFailed: () => void (failed += 1),
  };
  return {
    plan,
    limits,
    share: Math.max(1, Math.floor(limits.cap / Math.max(1, plan.roots(Date.now()).length))),
    out,
    detailFailures: () => failed,
    capped: () => capped,
    taken: () => (input.held ?? 0) + added,
    async readPage(partition, page) {
      if (requests > 0) await client.pause(plan.pageDelayMs);
      requests += 1;
      return plan.readPage(client, partition, page);
    },
    async takePage(items) {
      for (const item of items) {
        const isNew = !env.known(plan.idOf(item));
        if (isNew && (input.held ?? 0) + added >= limits.cap) {
          capped = true;
          continue;
        }
        const vacancy = await plan.build(item, env);
        if (vacancy === 'defer') return false;
        if (!vacancy) continue;
        if (isNew && !out.has(vacancy.id)) added += 1;
        out.set(vacancy.id, vacancy);
      }
      return true;
    },
  };
}

/** Свежему окну — не больше половины опроса: вторая половина двигает основной обход. */
async function readPreamble<P, I>(session: Session<P, I>, nowMs: number, stillTime: () => boolean) {
  const room = () => stillTime() && session.out.size < session.limits.maxItems / 2;
  for (const partition of session.plan.preamble?.(nowMs) ?? []) {
    for (let page = 0; page < session.plan.maxPages && room(); page += 1) {
      const result = await session.readPage(partition, page);
      if (!(await session.takePage(result.items)) || !result.more) break;
    }
  }
}

/** Обход неполный: по нему ничего не снимается. Помнится первая причина. */
function spoil<P>(cursor: PlatformCursor<P>, reason: string): PlatformCursor<P> {
  return cursor.dirty ? cursor : { ...cursor, dirty: true, reason };
}

/** Часть кончилась или пропущена: следующая читается с начала. */
function leavePartition<P>(cursor: PlatformCursor<P>): PlatformCursor<P> {
  const { read: _read, total: _total, ...kept } = cursor;
  return { ...kept, stack: cursor.stack.slice(0, -1), page: 0 };
}

function afterFailure<P>(cursor: PlatformCursor<P>): PlatformCursor<P> {
  const spoiled = spoil(cursor, 'page_failed');
  const failures = cursor.failures + 1;
  return failures >= MAX_FAILURES
    ? { ...leavePartition(spoiled), failures: 0 }
    : { ...spoiled, failures };
}

/**
 * Прочитанная страница. Число площадки — последнее ненулевое; снимать можно, только если
 * список с ним сошёлся без допуска. Без числа (0 или нет) часть не подтверждена. Пустой
 * без числа может быть только половина разрезанной части: её проверит сумма.
 */
function afterPage<P, I>(
  plan: PlatformPlan<P, I>,
  cursor: PlatformCursor<P>,
  result: PlatformPage<I>,
): PlatformCursor<P> {
  const received = result.received ?? result.items.length;
  const read = (cursor.read ?? 0) + received;
  const total = result.total || cursor.total;
  const emptyHalf =
    !result.total && received === 0 && cursor.page === 0 && (cursor.splits?.length ?? 0) > 0;
  const counted = { ...cursor, read, total, seen: (cursor.seen ?? 0) + received, failures: 0 };
  const checked = result.total || emptyHalf ? counted : spoil(counted, 'no_count');
  if (result.more && checked.page + 1 < plan.maxPages)
    return { ...checked, page: checked.page + 1 };
  if (result.more) return leavePartition(spoil(checked, 'page_limit'));
  const short = total !== undefined && read < total;
  return leavePartition(short ? spoil(checked, 'short') : checked);
}

/** Слишком большая часть заменяется половинами; её число запоминается для сверки. */
function splitPartition<P, I>(
  plan: PlatformPlan<P, I>,
  cursor: PlatformCursor<P>,
  total: number,
  children: readonly P[],
): PlatformCursor<P> {
  const { read: _read, total: _total, ...kept } = cursor;
  const stack = cursor.stack.slice(0, -1);
  const split = {
    ...kept,
    stack: [...stack, ...children],
    splits: [
      ...(cursor.splits ?? []),
      { part: cursor.stack.at(-1), depth: stack.length, total, seen: cursor.seen ?? 0 },
    ],
    page: 0,
    failures: 0,
  };
  return plan.losslessSplit ? split : spoil(split, 'lossy_split');
}

/** Сколько записей в части сейчас; `undefined` — площадка не сказала. */
async function countNow<P, I>(session: Session<P, I>, part: P): Promise<number | undefined> {
  try {
    const { total } = await session.readPage(part, 0);
    return total || undefined;
  } catch (error) {
    if (isCancelled(error)) throw error;
    return undefined;
  }
}

/**
 * Половины прочитаны — вместе они обязаны дать число целой части. Записи снимаются с площадки
 * и во время обхода, поэтому при нехватке число целого переспрашивается и берётся меньшее.
 */
async function checkSplits<P, I>(
  session: Session<P, I>,
  cursor: PlatformCursor<P>,
): Promise<PlatformCursor<P>> {
  const splits = cursor.splits ?? [];
  const done = splits.filter((split) => cursor.stack.length <= split.depth);
  if (done.length === 0) return cursor;
  let next: PlatformCursor<P> = { ...cursor, splits: splits.slice(0, splits.length - done.length) };
  for (const split of done) {
    const read = (cursor.seen ?? 0) - split.seen;
    if (read >= split.total) continue;
    const now = await countNow(session, split.part as P);
    if (now === undefined || read < Math.min(split.total, now))
      next = spoil(next, `halves_short ${read}/${Math.min(split.total, now ?? split.total)}`);
  }
  return next;
}

/** Самые свежие записи корневой части в пределах её доли потолка. */
async function advanceShare<P, I>(
  session: Session<P, I>,
  cursor: PlatformCursor<P>,
  result: PlatformPage<I>,
): Promise<{ readonly cursor: PlatformCursor<P>; readonly stop: boolean }> {
  const read = cursor.read ?? 0;
  const items = result.items.slice(0, Math.max(0, session.share - read));
  if (!(await session.takePage(items))) return { cursor, stop: true };
  const done = read + items.length;
  const counted = { ...cursor, read: done, seen: (cursor.seen ?? 0) + items.length, failures: 0 };
  if (result.more && done < session.share && cursor.page + 1 < session.plan.maxPages)
    return { cursor: { ...counted, page: cursor.page + 1 }, stop: false };
  const empty = done === 0 && !result.total;
  return { cursor: leavePartition(empty ? spoil(counted, 'no_count') : counted), stop: false };
}

/** Одна страница вершины стека: новое место обхода и можно ли продолжать в этот опрос. */
async function advance<P, I>(
  session: Session<P, I>,
  cursor: PlatformCursor<P>,
  persist: (next: PlatformCursor<P>) => void,
): Promise<{ readonly cursor: PlatformCursor<P>; readonly stop: boolean }> {
  const { plan, out } = session;
  const partition = cursor.stack[cursor.stack.length - 1] as P;
  let result: PlatformPage<I>;
  try {
    result = await session.readPage(partition, cursor.page);
  } catch (error) {
    if (isCancelled(error)) throw error;
    const next = afterFailure(cursor);
    persist(next);
    // Ничего не прочитано за опрос — отказ площадки; иначе отдаём прочитанное.
    if (out.size === 0) throw error;
    return { cursor: next, stop: true };
  }
  if (plan.newestPerRoot) return advanceShare(session, cursor, result);
  // Индекс sitemap: сам записей не несёт, его вложенные файлы встают на его место.
  if (result.children?.length) {
    const left = leavePartition(cursor);
    const stack = [...left.stack, ...(result.children as readonly P[])];
    return { cursor: { ...left, stack, failures: 0 }, stop: false };
  }
  const oversized =
    cursor.page === 0 &&
    plan.maxPerPartition !== undefined &&
    (result.total ?? 0) > plan.maxPerPartition;
  const children = oversized ? plan.split?.(partition) : undefined;
  if (children?.length) {
    return { cursor: splitPartition(plan, cursor, result.total ?? 0, children), stop: false };
  }
  const marked = oversized ? spoil(cursor, 'oversized') : cursor;
  const taken = await session.takePage(result.items);
  // Потолок обход неполным не делает: список прочитан, отсутствие взятой карточки — подтверждение.
  if (!taken) return { cursor: marked, stop: true };
  return { cursor: afterPage(plan, marked, result), stop: false };
}

/**
 * Обход закончен: снимать можно, только если и этот, и прошлый прошли целиком. Пустой или
 * обвалившийся обход не подтверждение: отсчёт двух полных обходов начинается заново.
 */
function closeCycle<P>(cursor: PlatformCursor<P>, sourceId: string) {
  if (cursor.dirty) {
    console.warn(
      JSON.stringify({ event: 'platform_cycle_incomplete', sourceId, reason: cursor.reason }),
    );
    return { cursor, drop: undefined };
  }
  const { previousCycleStartedAt, ...done } = cursor;
  const seen = cursor.seen ?? 0;
  if (seen === 0 || seen < (cursor.baseline ?? 0) * COLLAPSE_SHARE) {
    console.warn(
      JSON.stringify({ event: 'platform_cycle_collapsed', sourceId, seen, was: cursor.baseline }),
    );
    return { cursor: { ...done, baseline: seen || cursor.baseline }, drop: undefined };
  }
  return {
    cursor: { ...done, baseline: seen, previousCycleStartedAt: cursor.cycleStartedAt },
    drop: previousCycleStartedAt,
  };
}

/** Место из файла годится, только если оно целое и свежее. */
function resumable<P>(value: unknown, nowMs: number): PlatformCursor<P> | undefined {
  const cursor = value as PlatformCursor<P> | undefined;
  const whole =
    Array.isArray(cursor?.stack) &&
    typeof cursor.page === 'number' &&
    typeof cursor.cycleStartedAt === 'string';
  return whole && nowMs - (cursor.savedAt ?? nowMs) <= STALE_CURSOR_MS ? cursor : undefined;
}

/** Строки журнала о том, что порция не взяла: потолок площадки и неоткрытые карточки. */
function logLimits<P, I>(
  session: Session<P, I>,
  cursor: PlatformCursor<P>,
  sourceId: string,
): void {
  if (session.capped()) {
    const { seen, baseline } = cursor;
    console.warn(
      JSON.stringify({
        event: 'platform_cap_reached',
        sourceId,
        taken: session.taken(),
        cap: session.limits.cap,
        seenThisWalk: seen,
        seenLastWalk: baseline,
      }),
    );
  }
  if (session.detailFailures() > 0) {
    console.warn(
      JSON.stringify({
        event: 'platform_detail_failed',
        sourceId,
        failed: session.detailFailures(),
      }),
    );
  }
}

/** Записывает место прошлого опроса и отдаёт, куда класть место этого. */
function deferredStore(store: CursorStore, sourceId: string, now: () => number) {
  const pending = unsaved.get(store) ?? new Map<string, PlatformCursor>();
  unsaved.set(store, pending);
  const previous = pending.get(sourceId);
  if (previous) store.save(sourceId, previous);
  return {
    save: (next: PlatformCursor) => void pending.set(sourceId, { ...next, savedAt: now() }),
    /** Улов записан: место кладётся в файл сразу, не дожидаясь следующего опроса. */
    commit: () => {
      const next = pending.get(sourceId);
      if (next) store.save(sourceId, next);
    },
  };
}

export async function readPortion<P, I>(input: PortionInput<P, I>): Promise<PortionResult> {
  const { plan, store, sourceId, limits } = input;
  const now = input.now ?? Date.now;
  const started = now();
  const deadline = started + limits.maxReadMs;
  const { save, commit } = deferredStore(store, sourceId, now);
  const session = openSession(input);
  try {
    await readPreamble(session, now(), () => now() < started + limits.maxReadMs / 2);
  } catch (error) {
    if (isCancelled(error)) throw error;
    // Свежая часть не открылась: основной обход идёт; полный отказ площадки всплывёт на нём.
  }

  const stored = resumable<P>(store.load(sourceId), now());
  let cursor = stored?.stack.length
    ? stored
    : // Начало обхода — то же время, что пишется в карточки: иначе записи его первой
      // порции оказываются «раньше начала» и снимаются после одного пропуска.
      freshCursor(plan.roots(now()), input.context.observedAt, stored);
  while (cursor.stack.length > 0 && session.out.size < limits.maxItems && now() < deadline) {
    const step = await advance(session, cursor, save);
    cursor = await checkSplits(session, step.cursor);
    if (step.stop) break;
  }
  if (session.detailFailures() > 0) cursor = spoil(cursor, 'detail_failed');
  logLimits(session, cursor, sourceId);
  const closed =
    cursor.stack.length === 0 ? closeCycle(cursor, sourceId) : { cursor, drop: undefined };
  const drop = plan.dropsByWalk === false ? undefined : closed.drop;
  save(closed.cursor);
  return {
    vacancies: [...session.out.values()],
    partial: true,
    commit,
    ...(drop ? { dropObservedBefore: drop } : {}),
  };
}
