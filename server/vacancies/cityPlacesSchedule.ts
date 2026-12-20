/**
 * B879: обслуживание пересчитывает города изменившихся склеек и один раз проходит старые —
 * пачка за пачкой с паузой, чтобы сбор и веб-сервер писали между ними.
 */
import type { DatabaseSync } from 'node:sqlite';
import { backfillCityPlaces, cityPlacesProgress, refreshDirtyCities } from './cityPlacesTable';
import { readDiskCapacity } from './diskCapacity';
import { freeSpaceCritical } from './diskGuard';

interface PlacesLog {
  info(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}

const FIRST_RUN_MS = 4 * 60_000;
const PAUSE_MS = 200;
const IDLE_MS = 30_000;
const RETRY_MS = 60_000;
const BATCH_CLUSTERS = 500;
/** Расчёт синхронный: пока он идёт, остальное обслуживание стоит. */
const TICK_BUDGET_MS = 100;
const LOG_EVERY_MS = 60 * 60_000;
/**
 * Старые склейки дозаполняются, только пока свободно больше этого: таблицы добавят около
 * 0,8 ГБ, а при 8 ГБ приём вакансий останавливается (`diskGuard`). Метки изменений считаются всегда.
 */
export const BACKFILL_MIN_FREE_MB = 12 * 1024;

export interface CityPlacesOptions {
  /** Для проверки: свободное место в МБ; без него — по файловой системе базы. */
  readonly freeMb?: (databasePath: string) => number | undefined;
}

const freeMbOf = (databasePath: string): number | undefined =>
  readDiskCapacity(databasePath)?.diskFreeMb;

/** Места неизвестно (`:memory:`, нет доступа) — не мешаем: решает `freeSpaceCritical`. */
export function roomToBackfill(
  databasePath: string | null,
  freeMb: CityPlacesOptions['freeMb'] = freeMbOf,
): boolean {
  const free = databasePath ? freeMb(databasePath) : undefined;
  return free === undefined || free > BACKFILL_MIN_FREE_MB;
}

export function scheduleCityPlaces(
  database: DatabaseSync,
  log: PlacesLog,
  options: CityPlacesOptions = {},
): () => void {
  let timer: NodeJS.Timeout | undefined;
  let completed = false;
  const startedAt = Date.now();
  let loggedAt = startedAt;
  const next = (delay: number) => {
    timer = setTimeout(run, delay);
    timer.unref();
  };
  /** Пока идут старые склейки, меткам половина такта, остаток — старым. */
  const tick = (): number => {
    const tickStartedAt = performance.now();
    const marked = refreshDirtyCities(database, {
      limit: BATCH_CLUSTERS,
      budgetMs: completed ? TICK_BUDGET_MS : TICK_BUDGET_MS / 2,
      now: Date.now(),
    });
    const budgetMs = TICK_BUDGET_MS - (performance.now() - tickStartedAt);
    if (!completed && budgetMs > 0 && roomToBackfill(database.location(), options.freeMb)) {
      completed = backfillCityPlaces(database, { limit: BATCH_CLUSTERS, budgetMs, now: Date.now() });
      if (completed) log.info({ ms: Date.now() - startedAt }, 'city-places-completed');
    }
    return marked;
  };
  const run = () => {
    try {
      // B878: производная таблица на полном диске не строится.
      if (freeSpaceCritical(database.location())) return next(RETRY_MS);
      const marked = tick();
      if (Date.now() - loggedAt >= LOG_EVERY_MS) {
        loggedAt = Date.now();
        log.info(cityPlacesProgress(database), 'city-places-progress');
      }
      next(completed && marked === 0 ? IDLE_MS : PAUSE_MS);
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
