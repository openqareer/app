import type { SitePageCheckReport } from '../vacancies/sitePageCheck';
import { skipOnWal } from './walPressure';

const SITE_PAGE_CHECK_MS = 15 * 60_000;

/** Движок без обхода страниц (тестовые заглушки) таймер не заводит. */
export interface SitePageCheckEngine {
  runSitePageChecks?(stopped: () => boolean): Promise<SitePageCheckReport | undefined>;
}

interface StepLog {
  info(fields: object, message: string): void;
  error(fields: object, message: string): void;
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
  return [
    setInterval(
      skipOnWal(() => void step()),
      SITE_PAGE_CHECK_MS,
    ),
  ];
}
