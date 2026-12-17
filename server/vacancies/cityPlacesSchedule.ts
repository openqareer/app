/**
 * B879: обслуживание пересчитывает города изменившихся склеек и один раз проходит старые —
 * пачка за пачкой с паузой, чтобы сбор и веб-сервер писали между ними.
 */
import type { DatabaseSync } from 'node:sqlite';
import { backfillCityPlaces, refreshDirtyCities } from './cityPlacesTable';
import { freeSpaceCritical } from './diskGuard';

interface PlacesLog {
  info(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

const FIRST_RUN_MS = 4 * 60_000;
const PAUSE_MS = 100;
const IDLE_MS = 30_000;
const RETRY_MS = 60_000;
const BATCH_CLUSTERS = 500;

export function scheduleCityPlaces(database: DatabaseSync, log: PlacesLog): () => void {
  let timer: NodeJS.Timeout | undefined;
  let completed = false;
  const startedAt = Date.now();
  const next = (delay: number) => {
    timer = setTimeout(run, delay);
    timer.unref();
  };
  const run = () => {
    try {
      // B878: производная таблица на полном диске не строится.
      if (freeSpaceCritical(database.location())) return next(RETRY_MS);
      const dirty = refreshDirtyCities(database, BATCH_CLUSTERS);
      if (!completed) {
        completed = backfillCityPlaces(database, BATCH_CLUSTERS);
        if (completed) log.info({ ms: Date.now() - startedAt }, 'city-places-completed');
      }
      next(completed && dirty === 0 ? IDLE_MS : PAUSE_MS);
    } catch (error: unknown) {
      log.error(
        { errorName: error instanceof Error ? error.name : 'UnknownError' },
        'city-places-failed',
      );
      next(RETRY_MS);
    }
  };
  next(FIRST_RUN_MS);
  return () => clearTimeout(timer);
}
