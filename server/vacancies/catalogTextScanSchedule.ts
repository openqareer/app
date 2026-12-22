/** B891: окно за окном с паузой; круг закончен — следующий через час (новые карточки). */
import type { DatabaseSync } from 'node:sqlite';
import { readDiskCapacity } from './diskCapacity';
import { createWalGate } from './textFillGuard';
import { createCatalogTextScan, type HideNoTextMode } from './catalogTextHidden';
import { createLoopGate } from './loopGate';

const BETWEEN_STEPS_MS = 10_000;
const BETWEEN_PASSES_MS = 60 * 60_000;
const AFTER_FAILURE_MS = 10 * 60_000;
// B901 21.12: см. catalogAddressFillSchedule — процесс живёт меньше прежних 15 минут.
const FIRST_STEP_MS = 3 * 60_000;
const REPORT_EVERY_STEPS = 60;
/** Ожидание WAL короткое: порог проверяется чаще, чем меняется пила WAL. */
const WAITING_MS = 60_000;

export function scheduleCatalogTextScan(
  database: DatabaseSync,
  mode: HideNoTextMode,
  log: {
    info(context: Record<string, unknown>, message: string): void;
    error(context: Record<string, unknown>, message: string): void;
  },
): void {
  if (mode === 'off') return;
  const scan = createCatalogTextScan(database);
  const walOpen = createWalGate();
  const loopFree = createLoopGate();
  let steps = 0;
  const run = (): void => {
    let delay = BETWEEN_STEPS_MS;
    try {
      const wal = readDiskCapacity(database.location() ?? undefined)?.walSizeMb ?? 0;
      if (!walOpen(wal)) {
        log.info({ mode, walSizeMb: wal }, 'catalog-text-scan-waiting');
        delay = WAITING_MS;
      } else if (loopFree()) {
        const tally = scan.step();
        steps += 1;
        if (tally.passFinished || steps % REPORT_EVERY_STEPS === 0)
          log.info({ mode, ...tally }, 'catalog-text-scan-progress');
        if (tally.passFinished) delay = BETWEEN_PASSES_MS;
      }
    } catch (error: unknown) {
      log.error({ errorName: (error as Error).name }, 'catalog-text-scan-failed');
      delay = AFTER_FAILURE_MS;
    }
    setTimeout(run, delay).unref();
  };
  setTimeout(run, FIRST_STEP_MS).unref();
}
