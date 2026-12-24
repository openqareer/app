/**
 * B934: перенос одного результата из буфера в основную базу. Порядок такой, что
 * обрыв в любом месте даёт только повтор: замена среза тем же списком пулу не
 * вредит, а счётчики и номер `applied` пишутся одной транзакцией.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { CollectorBuffer, CollectorLog } from './collectorBuffer';
import type { CollectorLedger } from './collectorLedger';
import type { StoredResult } from './collectorResult';

export interface ApplyHandlers {
  /** Замена среза пула. Для результата с ошибкой не вызывается. */
  replaceSlice(result: StoredResult): Promise<void> | void;
  /** Счётчики, 404, состояние источника, курсор. Выполняется внутри транзакции: синхронно. */
  commit(result: StoredResult): void;
}

export interface ApplyContext {
  readonly database: DatabaseSync;
  readonly buffer: CollectorBuffer;
  readonly ledger: CollectorLedger;
  readonly log?: Pick<CollectorLog, 'warn'>;
  /** Отказ не по вине результата (остановка службы): попытка не считается. */
  readonly isTransient?: () => boolean;
}

export type ApplyOutcome = 'idle' | 'applied' | 'duplicate' | 'stale' | 'busy' | 'failed';

const SQLITE_BUSY = 5;
const SQLITE_LOCKED = 6;

/** Занятая основная база — не вина результата: попытка не считается. */
function isBusyError(error: unknown): boolean {
  const primary = ((error as { errcode?: number }).errcode ?? 0) & 0xff;
  return primary === SQLITE_BUSY || primary === SQLITE_LOCKED;
}

function inTransaction(database: DatabaseSync, work: () => void): void {
  database.exec('BEGIN IMMEDIATE');
  try {
    work();
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

async function apply(
  { database, buffer, ledger }: ApplyContext,
  result: StoredResult,
  handlers: ApplyHandlers,
  before: Promise<boolean>,
): Promise<ApplyOutcome> {
  if (result.seq <= ledger.appliedSeq(buffer.epoch)) return 'duplicate';
  if (ledger.isStale(result.sourceId, result.readAtMs)) {
    if (!(await before)) return 'busy';
    inTransaction(database, () => ledger.markApplied(buffer.epoch, result));
    return 'stale';
  }
  if (result.kind !== 'error') await handlers.replaceSlice(result);
  // Номер `applied` только растёт: раньше предыдущего не фиксируем, иначе его повтор сочли бы принятым.
  if (!(await before)) return 'busy';
  inTransaction(database, () => {
    handlers.commit(result);
    ledger.markApplied(buffer.epoch, result);
  });
  return 'applied';
}

/**
 * Отказ самого буфера (диск, блокировка) приём не роняет: `busy` — вызывающий
 * ждёт и повторяет. Применённый, но не удалённый результат повтор увидит по номеру.
 * `before` — принят ли предыдущий по номеру; при `false` этот повторится позже.
 */
export async function applyResult(
  context: ApplyContext,
  result: StoredResult,
  handlers: ApplyHandlers,
  before: Promise<boolean> = Promise.resolve(true),
): Promise<ApplyOutcome> {
  try {
    let outcome: ApplyOutcome;
    try {
      outcome = await apply(context, result, handlers, before);
    } catch (error) {
      if (isBusyError(error) || context.isTransient?.()) return 'busy';
      context.buffer.fail(result.seq, (error as Error).message);
      return 'failed';
    }
    if (outcome !== 'busy') context.buffer.remove(result.seq);
    return outcome;
  } catch (error) {
    context.log?.warn({ reason: (error as Error).message }, 'collector-buffer-failed');
    return 'busy';
  }
}

/** Самый старый результат буфера. */
export async function applyNext(
  context: ApplyContext,
  handlers: ApplyHandlers,
): Promise<ApplyOutcome> {
  let result: StoredResult | undefined;
  try {
    result = context.buffer.next();
  } catch (error) {
    context.log?.warn({ reason: (error as Error).message }, 'collector-buffer-failed');
    return 'busy';
  }
  return result ? applyResult(context, result, handlers) : 'idle';
}
