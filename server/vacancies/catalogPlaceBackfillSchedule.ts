/**
 * Таймер прохода мест каталога для городов-тёзок. Пачка за пачкой с паузой, чтобы опрос
 * источников и веб-сервер писали между ними; после последней пачки таймер не ставится,
 * после перезапуска проход продолжается с курсора.
 */
import type { DatabaseSync } from 'node:sqlite';
import { runCatalogPlaceBackfillBatch } from './catalogPlaceBackfill';

interface BackfillLog {
  info(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

const FIRST_RUN_MS = 2 * 60_000;
const PAUSE_MS = 500;
const RETRY_MS = 60_000;
const BATCH_ROWS = 200;
const LOG_EVERY_BATCHES = 20;

export function scheduleCatalogPlaceBackfill(database: DatabaseSync, log: BackfillLog): () => void {
  let timer: NodeJS.Timeout | undefined;
  let batches = 0;
  let updated = 0;
  const next = (delay: number) => {
    timer = setTimeout(run, delay);
    timer.unref();
  };
  const run = () => {
    try {
      const result = runCatalogPlaceBackfillBatch(database, BATCH_ROWS);
      batches += 1;
      updated += result.updated;
      if (result.completed) {
        log.info({ batches, updated }, 'catalog-place-backfill-completed');
        return;
      }
      if (batches % LOG_EVERY_BATCHES === 0)
        log.info({ batches, updated }, 'catalog-place-backfill-progress');
      next(PAUSE_MS);
    } catch (error: unknown) {
      log.error(
        { errorName: error instanceof Error ? error.name : 'UnknownError', batches },
        'catalog-place-backfill-failed',
      );
      next(RETRY_MS);
    }
  };
  next(FIRST_RUN_MS);
  return () => clearTimeout(timer);
}
