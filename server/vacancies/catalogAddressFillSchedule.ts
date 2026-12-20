/**
 * B897: расписание дозаполнения адресов каталога. Окно за окном с паузой; WAL выше порога или запас
 * диска ниже критического — ждём. Круг закончен — следующий через 6 часов (новые кластеры).
 * `OPENQAREER_CATALOG_ADDRESS_FILL`: `off` — ничего, `count` — считает без записи, иначе — пишет.
 */
import type { DatabaseSync } from 'node:sqlite';
import { readDiskCapacity } from './diskCapacity';
import { CRITICAL_FREE_MB, hasRoomMb } from './diskGuard';
import { createWalGate } from './textFillGuard';
import { createCatalogAddressFill } from './catalogAddressFill';

export type AddressFillMode = 'off' | 'count' | 'on';

export function addressFillMode(value: string | undefined): AddressFillMode {
  return value === 'off' || value === 'count' ? value : 'on';
}

const BETWEEN_STEPS_MS = 1_000;
const BETWEEN_PASSES_MS = 6 * 3_600_000;
const WAITING_MS = 10 * 60_000;
const FIRST_STEP_MS = 20 * 60_000;
const REPORT_EVERY_STEPS = 100;

type Log = {
  info(context: Record<string, unknown>, message: string): void;
  error(context: Record<string, unknown>, message: string): void;
};

export function scheduleCatalogAddressFill(
  database: DatabaseSync,
  mode: AddressFillMode,
  log: Log,
): void {
  if (mode === 'off') return;
  const fill = createCatalogAddressFill(database, { dryRun: mode === 'count' });
  const walOpen = createWalGate();
  let steps = 0;
  const run = (): void => {
    let delay = BETWEEN_STEPS_MS;
    try {
      const wal = readDiskCapacity(database.location() ?? undefined)?.walSizeMb ?? 0;
      if (!walOpen(wal) || !hasRoomMb(database, CRITICAL_FREE_MB)) {
        log.info({ mode, walSizeMb: wal }, 'catalog-address-fill-waiting');
        delay = WAITING_MS;
      } else {
        const tally = fill.step();
        steps += 1;
        if (tally.passFinished) {
          log.info({ mode, ...tally }, 'catalog-address-fill-pass-finished');
          delay = BETWEEN_PASSES_MS;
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
