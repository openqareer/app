import type { LinkedinClosureReport } from '../vacancies/linkedinClosureCheck';
import { skipOnWal } from './walPressure';

const LINKEDIN_CLOSURE_MS = 60_000;

/** Движок без проверки (тестовые заглушки, нет бюджета) таймер не заводит. */
export interface LinkedinClosureEngine {
  runLinkedinClosureChecks?(stopped: () => boolean): Promise<LinkedinClosureReport | undefined>;
}

interface StepLog {
  info(fields: object, message: string): void;
  error(fields: object, message: string): void;
}

/** B911: такт проверки закрытия LinkedIn; пока идёт один, второй не начинается. */
export function startLinkedinClosureChecks(
  engine: LinkedinClosureEngine,
  log: StepLog,
  stopped: () => boolean,
): NodeJS.Timeout[] {
  if (!engine.runLinkedinClosureChecks) return [];
  let running = false;
  const step = async (): Promise<void> => {
    if (running || stopped()) return;
    running = true;
    try {
      const report = await engine.runLinkedinClosureChecks!(stopped);
      if (report && (report.asked > 0 || report.refused)) {
        log.info({ ...report }, 'linkedin-closure-check-tick');
      }
    } catch (error: unknown) {
      const errorName = error instanceof Error ? error.name : 'UnknownError';
      log.error({ errorName }, 'linkedin-closure-check-failed');
    } finally {
      running = false;
    }
  };
  return [
    setInterval(
      skipOnWal(() => void step()),
      LINKEDIN_CLOSURE_MS,
    ),
  ];
}
