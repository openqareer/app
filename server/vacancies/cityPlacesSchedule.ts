/**
 * B879: обслуживание пересчитывает города изменившихся склеек и один раз проходит старые —
 * пачка за пачкой с паузой, чтобы сбор и веб-сервер писали между ними.
 */
import type { DatabaseSync } from 'node:sqlite';
import { backfillCityPlaces, cityPlacesProgress, refreshDirtyCities } from './cityPlacesTable';
import { readDiskCapacity } from './diskCapacity';
import { freeSpaceCritical, hasRoomMb } from './diskGuard';
import { walPressureHigh } from '../maintenance/walPressure';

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
 * Старые склейки дозаполняются, только пока запас (диск + свободные страницы базы) не меньше этого: таблицы добавят около
 * 0,8 ГБ, а при 6 ГБ приём вакансий останавливается (`diskGuard`). Метки изменений считаются всегда.
 */
export const BACKFILL_MIN_FREE_MB = 12 * 1024;

export interface CityPlacesOptions {
  /** Для проверки: чтение диска и свободных страниц базы; без него — настоящие. */
  readonly readDisk?: typeof readDiskCapacity;
  readonly readFreelist?: (database: DatabaseSync) => number;
}

/**
 * Запас = диск + свободные страницы базы (после пережатия файл не уменьшается), пол по самому диску
 * сохраняется (`HARD_FLOOR_MB`). Места неизвестно (`:memory:`) — не мешаем: решает `freeSpaceCritical`.
 */
export function roomToBackfill(database: DatabaseSync, options: CityPlacesOptions = {}): boolean {
  return hasRoomMb(
    database,
    BACKFILL_MIN_FREE_MB,
    options.readDisk,
    undefined,
    options.readFreelist,
  );
}

const critical = (database: DatabaseSync, options: CityPlacesOptions): boolean =>
  freeSpaceCritical(database, options.readDisk, undefined, options.readFreelist);

export function scheduleCityPlaces(
  database: DatabaseSync,
  log: PlacesLog,
  options: CityPlacesOptions = {},
): () => void {
  let timer: NodeJS.Timeout | undefined;
  let completed = false;
  const startedAt = Date.now();
  let loggedAt = startedAt;
  const next = (delay: number) => void (timer = setTimeout(run, delay).unref());
  /** Пока идут старые склейки, меткам половина такта, остаток — старым. */
  const tick = (): number => {
    const tickStartedAt = performance.now();
    const marked = refreshDirtyCities(database, {
      limit: BATCH_CLUSTERS,
      budgetMs: completed ? TICK_BUDGET_MS : TICK_BUDGET_MS / 2,
      now: Date.now(),
    });
    const budgetMs = TICK_BUDGET_MS - (performance.now() - tickStartedAt);
    if (!completed && budgetMs > 0 && roomToBackfill(database, options)) {
      completed = backfillCityPlaces(database, {
        limit: BATCH_CLUSTERS,
        budgetMs,
        now: Date.now(),
      });
      if (completed) log.info({ ms: Date.now() - startedAt }, 'city-places-completed');
    }
    return marked;
  };
  const run = () => {
    try {
      // B878: производная таблица на полном диске не строится.
      if (critical(database, options) || walPressureHigh()) return next(RETRY_MS);
      const marked = tick();
      if (Date.now() - loggedAt >= LOG_EVERY_MS) {
        log.info(cityPlacesProgress(database), 'city-places-progress');
        loggedAt = Date.now();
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
