import type { SitePageCheckReport } from '../vacancies/sitePageCheck';
import { startSuccessFactorsChecks, type SuccessFactorsEngine } from './successFactorsStep';
import { skipOnWal } from './walPressure';

const SITE_PAGE_CHECK_MS = 15 * 60_000;
/** Первый такт после запуска: позже окна проверки выката, раньше полного интервала. */
const SITE_PAGE_FIRST_MS = 5 * 60_000;

/** Движок без обхода страниц (тестовые заглушки) таймер не заводит. */
export interface SitePageCheckEngine extends SuccessFactorsEngine {
  runSitePageChecks?(stopped: () => boolean): Promise<SitePageCheckReport | undefined>;
}

interface StepLog {
  info(fields: object, message: string): void;
  error(fields: object, message: string): void;
}

/** B911: таймеры обоих обходов страниц — сайтов компаний и закрытых SuccessFactors. */
export function startPageChecks(
  engine: SitePageCheckEngine,
  log: StepLog,
  stopped: () => boolean,
): NodeJS.Timeout[] {
  return [
    ...startSitePageChecks(engine, log, stopped),
    ...startSuccessFactorsChecks(engine, log, stopped),
  ];
}

/** B911: такт обхода страниц сайтов компаний; пока идёт один, второй не начинается. */
export function startSitePageChecks(
  engine: SitePageCheckEngine,
  log: StepLog,
  stopped: () => boolean,
): NodeJS.Timeout[] {
  if (!engine.runSitePageChecks) return [];
  let running = false;
  const step = async (): Promise<void> => {
    if (running || stopped()) return;
    running = true;
    try {
      const report = await engine.runSitePageChecks!(stopped);
      if (report) log.info({ ...report }, 'site-page-check-tick');
    } catch (error: unknown) {
      const errorName = error instanceof Error ? error.name : 'UnknownError';
      log.error({ errorName }, 'site-page-check-failed');
    } finally {
      running = false;
    }
  };
  // B878: выше предела WAL такт пропускается, как у остальных тяжёлых шагов.
  const tick = skipOnWal(() => void step());
  return [setTimeout(tick, SITE_PAGE_FIRST_MS), setInterval(tick, SITE_PAGE_CHECK_MS)];
}
