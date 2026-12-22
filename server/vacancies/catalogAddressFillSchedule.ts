/**
 * B897: расписание дозаполнения адресов каталога. Окно за окном с паузой; WAL выше порога или запас
 * диска ниже критического — ждём. Круг закончен — следующий через 6 часов (новые кластеры).
 * `OPENQAREER_CATALOG_ADDRESS_FILL`: `off` — ничего, `count` — считает без записи, иначе — пишет.
 */
import type { DatabaseSync } from 'node:sqlite';
import { readDiskCapacity } from './diskCapacity';
import { CRITICAL_FREE_MB, hasWriteRoomMb } from './diskGuard';
import { createWalGate } from './textFillGuard';
import {
  ADDRESS_FILL_REST_MS,
  ADDRESS_FILL_STEP_BUDGET_MS,
  createCatalogAddressFill,
} from './catalogAddressFill';
import { createLoopGate } from './loopGate';

export type AddressFillMode = 'off' | 'count' | 'on';

export function addressFillMode(value: string | undefined): AddressFillMode {
  return value === 'off' || value === 'count' ? value : 'on';
}

// B901 22.12: шаг 400 мс раз в 30 с — не больше 8 с за 10 минут (было 72–132 с).
const BETWEEN_STEPS_MS = 30_000;
const WAITING_MS = 60_000;
// B901 21.12: обслуживание живёт 9–25 минут между выкатками; первый шаг через 20 минут почти никогда не наступал.
const FIRST_STEP_MS = 3 * 60_000;
const REPORT_EVERY_STEPS = 10;

type Log = {
  info(context: Record<string, unknown>, message: string): void;
  error(context: Record<string, unknown>, message: string): void;
};

/** Запас диска (диск + freelist), с которого проход ждёт: как порог приёма пула, 6 ГБ. */
export const ADDRESS_FILL_MIN_ROOM_MB = CRITICAL_FREE_MB;

export type FillWait = 'wal' | 'disk' | null;

/** Причина ожидания или `null`; ворота WAL — с гистерезисом, поэтому состояние держит вызывающий. */
export function fillWait(walOpen: boolean, roomOk: boolean): FillWait {
  if (!walOpen) return 'wal';
  return roomOk ? null : 'disk';
}

export function scheduleCatalogAddressFill(
  database: DatabaseSync,
  mode: AddressFillMode,
  log: Log,
): void {
  if (mode === 'off') return;
  const fill = createCatalogAddressFill(database, {
    dryRun: mode === 'count',
    budgetMs: ADDRESS_FILL_STEP_BUDGET_MS,
  });
  const walOpen = createWalGate();
  const loopFree = createLoopGate();
  let steps = 0;
  let waiting: FillWait = null;
  const run = (): void => {
    let delay = BETWEEN_STEPS_MS;
    try {
      const wal = readDiskCapacity(database.location() ?? undefined)?.walSizeMb ?? 0;
      const wait = fillWait(walOpen(wal), hasWriteRoomMb(database, ADDRESS_FILL_MIN_ROOM_MB));
      // Журнал только при смене состояния ворот, а не каждые десять минут ожидания.
      if (wait !== waiting) {
        log.info(
          { mode, walSizeMb: wal, wait },
          wait ? 'catalog-address-fill-waiting' : 'catalog-address-fill-resumed',
        );
        waiting = wait;
      }
      if (wait) {
        delay = WAITING_MS;
      } else if (loopFree()) {
        const tally = fill.step();
        steps += 1;
        if (tally.restingMs) {
          delay = tally.restingMs;
        } else if (tally.passFinished) {
          log.info({ mode, ...tally }, 'catalog-address-fill-pass-finished');
          delay = ADDRESS_FILL_REST_MS;
        } else if (steps % REPORT_EVERY_STEPS === 0) {
          log.info({ mode, ...tally }, 'catalog-address-fill-progress');
        }
      }
    } catch (error: unknown) {
      log.error({ errorName: (error as Error).name }, 'catalog-address-fill-failed');
      delay = WAITING_MS;
    }
    setTimeout(run, delay).unref();
  };
  setTimeout(run, FIRST_STEP_MS).unref();
}
