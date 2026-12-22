/**
 * B889: таймер заполнения `catalog_entry_facets`. Пачка за пачкой с паузой; ждёт, пока WAL выше
 * порога (`textFillGuard`) или запаса диска мало (`diskGuard`); после конца обоих проходов
 * просыпается раз в сутки проверить новую неделю курса. После перезапуска идёт с курсора.
 */
import type { DatabaseSync } from 'node:sqlite';
import { getCurrencyRates } from '../currency/cbrRates';
import { runCatalogFacetsBatch } from './catalogFacetsBackfill';
import { readDiskCapacity } from './diskCapacity';
import { freeSpaceCritical, hasRoomMb } from './diskGuard';
import { createWalGate } from './textFillGuard';

interface FacetsLog {
  info(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

const FIRST_RUN_MS = 3 * 60_000;
const PAUSE_MS = 500;
const WAIT_MS = 30_000;
const IDLE_MS = 24 * 60 * 60_000;
const RETRY_MS = 60_000;
const BATCH_ROWS = 200;
const LOG_EVERY_BATCHES = 200;
/** Таблица занимает около 0,15 ГБ; дозаполнение стоит, пока запас меньше этого (приём встаёт на 6 ГБ). */
export const FACETS_MIN_FREE_MB = 9 * 1024;

export interface FacetsScheduleOptions {
  readonly readDisk?: typeof readDiskCapacity;
  readonly walMb?: (database: DatabaseSync) => number;
}

export function scheduleCatalogFacets(
  database: DatabaseSync,
  log: FacetsLog,
  options: FacetsScheduleOptions = {},
): () => void {
  let timer: NodeJS.Timeout | undefined;
  let batches = 0;
  let written = 0;
  const walOpen = createWalGate();
  const wal =
    options.walMb ??
    ((db: DatabaseSync) =>
      (options.readDisk ?? readDiskCapacity)(db.location() ?? undefined)?.walSizeMb ?? 0);
  const next = (delay: number) => {
    timer = setTimeout(run, delay);
    timer.unref();
  };
  const run = () => {
    try {
      if (freeSpaceCritical(database, options.readDisk)) return next(RETRY_MS);
      if (!walOpen(wal(database)) || !hasRoomMb(database, FACETS_MIN_FREE_MB, options.readDisk)) {
        return next(WAIT_MS);
      }
      const result = runCatalogFacetsBatch(database, BATCH_ROWS, getCurrencyRates());
      batches += 1;
      written += result.written;
      if (result.completed) {
        log.info({ batches, written }, 'catalog-facets-backfill-completed');
        batches = 0;
        written = 0;
        return next(IDLE_MS);
      }
      if (batches % LOG_EVERY_BATCHES === 0) {
        log.info({ batches, written }, 'catalog-facets-backfill-progress');
      }
      next(PAUSE_MS);
    } catch (error: unknown) {
      log.error(
        { errorName: error instanceof Error ? error.name : 'UnknownError', batches },
        'catalog-facets-backfill-failed',
      );
      next(RETRY_MS);
    }
  };
  next(FIRST_RUN_MS);
  return () => clearTimeout(timer);
}
