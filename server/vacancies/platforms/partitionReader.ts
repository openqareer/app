import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import type { FeedClient } from '../freehire/feedClient';
import type { JsonAdapterContext } from '../jsonVacancyRecord';
import type { CursorStore, PlatformCursor } from './cursorStore';

/**
 * B886: чтение площадки целиком порциями. Площадка делится на части (отрезки времени, страны),
 * каждая читается постранично; опрос отдаёт не больше `maxItems` вакансий и запоминает место.
 * Чтение всегда частичное. Снятие — только по подтверждению: когда два полных обхода подряд не
 * видели запись (`dropObservedBefore` — начало предыдущего обхода). Обход с пропуском, потолком
 * или усечённой частью снимать не вправе.
 */
export interface PlatformPage<I> {
  readonly items: readonly I[];
  /** Сколько записей в части по счёту площадки: по нему часть дробится. */
  readonly total?: number;
  readonly more: boolean;
}

export interface BuildEnv {
  readonly client: FeedClient;
  readonly context: JsonAdapterContext;
  readonly sourceId: string;
  readonly known: (externalId: string) => UnifiedVacancy | undefined;
  /** `false` — квота карточек этого опроса потрачена: вернуть `defer`. */
  takeDetail(): boolean;
}

export interface PlatformPlan<P, I> {
  /** Части нового обхода; вершина стека читается первой. */
  roots(nowMs: number): readonly P[];
  /** Части, которые читаются каждый опрос до продолжения обхода (свежее). */
  preamble?(nowMs: number): readonly P[];
  readPage(client: FeedClient, partition: P, page: number): Promise<PlatformPage<I>>;
  build(item: I, env: BuildEnv): Promise<UnifiedVacancy | 'defer' | undefined>;
  /** Больше записей в части площадка не отдаёт. */
  readonly maxPerPartition?: number;
  split?(partition: P): readonly P[] | undefined;
  readonly maxPages: number;
  readonly pageDelayMs: number;
}

export interface ReaderLimits {
  readonly maxItems: number;
  readonly maxReadMs: number;
  readonly maxDetails: number;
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

export interface PortionResult {
  readonly vacancies: readonly UnifiedVacancy[];
  readonly partial: true;
  readonly dropObservedBefore?: string;
}

export interface PortionInput<P, I> {
  readonly plan: PlatformPlan<P, I>;
  readonly store: CursorStore;
  readonly client: FeedClient;
  readonly context: JsonAdapterContext;
  readonly sourceId: string;
  readonly getKnownVacancy?: (id: string) => UnifiedVacancy | undefined;
  readonly limits: ReaderLimits;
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
    dirty: false,
    emitted: 0,
    failures: 0,
  };
}

interface Session<P, I> {
  readonly plan: PlatformPlan<P, I>;
  readonly limits: ReaderLimits;
  readonly out: Map<string, UnifiedVacancy>;
  readPage(partition: P, page: number): Promise<PlatformPage<I>>;
  /** `false` — часть страницы отложена: эта же страница читается в следующий опрос. */
  takePage(items: readonly I[]): Promise<boolean>;
}

function openSession<P, I>(input: PortionInput<P, I>): Session<P, I> {
  const { plan, client, context, sourceId, limits } = input;
  const out = new Map<string, UnifiedVacancy>();
  let details = 0;
  let requests = 0;
  const env: BuildEnv = {
    client,
    context,
    sourceId,
    known: (externalId) => input.getKnownVacancy?.(`${sourceId}:${externalId}`),
    takeDetail: () => (details < limits.maxDetails ? (details += 1) > 0 : false),
  };
  return {
    plan,
    limits,
    out,
    async readPage(partition, page) {
      if (requests > 0) await client.pause(plan.pageDelayMs);
      requests += 1;
      return plan.readPage(client, partition, page);
    },
    async takePage(items) {
      for (const item of items) {
        const vacancy = await plan.build(item, env);
        if (vacancy === 'defer') return false;
        if (vacancy) out.set(vacancy.id, vacancy);
      }
      return true;
    },
  };
}

async function readPreamble<P, I>(session: Session<P, I>, nowMs: number, stillTime: () => boolean) {
  for (const partition of session.plan.preamble?.(nowMs) ?? []) {
    for (let page = 0; page < session.plan.maxPages && stillTime(); page += 1) {
      const result = await session.readPage(partition, page);
      if (!(await session.takePage(result.items)) || !result.more) break;
    }
  }
}

/** Одна страница вершины стека: новое место обхода и можно ли продолжать в этот опрос. */
async function advance<P, I>(
  session: Session<P, I>,
  cursor: PlatformCursor<P>,
  persist: (next: PlatformCursor<P>) => void,
): Promise<{ readonly cursor: PlatformCursor<P>; readonly stop: boolean }> {
  const { plan, limits, out } = session;
  const partition = cursor.stack[cursor.stack.length - 1] as P;
  const rest = cursor.stack.slice(0, -1);
  let result: PlatformPage<I>;
  try {
    result = await session.readPage(partition, cursor.page);
  } catch (error) {
    const failures = cursor.failures + 1;
    const next =
      failures >= MAX_FAILURES
        ? { ...cursor, stack: rest, page: 0, dirty: true, failures: 0 }
        : { ...cursor, failures };
    persist(next);
    // Ничего не прочитано за опрос — отказ площадки; иначе отдаём прочитанное.
    if (out.size === 0) throw error;
    return { cursor: next, stop: true };
  }
  const oversized =
    cursor.page === 0 &&
    plan.maxPerPartition !== undefined &&
    (result.total ?? 0) > plan.maxPerPartition;
  const children = oversized ? plan.split?.(partition) : undefined;
  // Дроблёная часть не обещает тех же записей (у части нет кода профессии): обход не снимает.
  if (children?.length)
    return {
      cursor: { ...cursor, stack: [...rest, ...children], dirty: true, failures: 0 },
      stop: false,
    };
  const before = out.size;
  const complete = await session.takePage(result.items);
  const counted = {
    ...cursor,
    dirty: cursor.dirty || oversized,
    emitted: cursor.emitted + (out.size - before),
    failures: 0,
  };
  if (!complete) return { cursor: counted, stop: true };
  const moved =
    result.more && counted.page + 1 < plan.maxPages
      ? { ...counted, page: counted.page + 1 }
      : { ...counted, stack: rest, page: 0, dirty: counted.dirty || result.more };
  return {
    cursor: moved.emitted >= limits.cap ? { ...moved, stack: [], dirty: true } : moved,
    stop: false,
  };
}

/** Обход закончен: снимать можно, только если и этот, и прошлый прошли целиком. */
function closeCycle<P>(cursor: PlatformCursor<P>) {
  const { previousCycleStartedAt, ...done } = cursor;
  return cursor.dirty
    ? { cursor: done, drop: undefined }
    : {
        cursor: { ...done, previousCycleStartedAt: cursor.cycleStartedAt },
        drop: previousCycleStartedAt,
      };
}

/** Место из файла годится, только если оно целое и свежее. */
function resumable<P>(value: unknown, nowMs: number): PlatformCursor<P> | undefined {
  const cursor = value as PlatformCursor<P> | undefined;
  const whole =
    Array.isArray(cursor?.stack) &&
    typeof cursor.page === 'number' &&
    typeof cursor.emitted === 'number' &&
    typeof cursor.cycleStartedAt === 'string';
  return whole && nowMs - (cursor.savedAt ?? nowMs) <= STALE_CURSOR_MS ? cursor : undefined;
}

export async function readPortion<P, I>(input: PortionInput<P, I>): Promise<PortionResult> {
  const { plan, store, sourceId, limits } = input;
  const now = input.now ?? Date.now;
  const deadline = now() + limits.maxReadMs;
  const session = openSession(input);
  try {
    await readPreamble(session, now(), () => now() < deadline);
  } catch {
    // Свежая часть не открылась: основной обход идёт; полный отказ площадки всплывёт на нём.
  }
  const save = (next: PlatformCursor<P>) => store.save(sourceId, { ...next, savedAt: now() });

  const stored = resumable<P>(store.load(sourceId), now());
  let cursor = stored?.stack.length
    ? stored
    : freshCursor(plan.roots(now()), new Date(now()).toISOString(), stored);
  while (cursor.stack.length > 0 && session.out.size < limits.maxItems && now() < deadline) {
    const step = await advance(session, cursor, save);
    cursor = step.cursor;
    if (step.stop) break;
  }
  const closed = cursor.stack.length === 0 ? closeCycle(cursor) : { cursor, drop: undefined };
  save(closed.cursor);
  return {
    vacancies: [...session.out.values()],
    partial: true,
    ...(closed.drop ? { dropObservedBefore: closed.drop } : {}),
  };
}
