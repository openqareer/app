import type { SfReport } from '../vacancies/successFactorsCheck';
import { skipOnWal } from './walPressure';

const SF_CHECK_MS = 15 * 60_000;

/** Движок без проверки страниц (тестовые заглушки) таймер не заводит. */
export interface SuccessFactorsEngine {
  runSuccessFactorsCheck?(stopped: () => boolean): Promise<SfReport | undefined>;
}

interface StepLog {
  info(fields: object, message: string): void;
  error(fields: object, message: string): void;
}

/** B911: такт проверки страниц SuccessFactors; пока идёт один, второй не начинается. */
export function startSuccessFactorsChecks(
  engine: SuccessFactorsEngine,
  log: StepLog,
  stopped: () => boolean,
): NodeJS.Timeout[] {
  if (!engine.runSuccessFactorsCheck) return [];
  const step = async (): Promise<void> => {
    if (stopped()) return;
    try {
      const report = await engine.runSuccessFactorsCheck!(stopped);
      if (report) log.info({ ...report }, 'sf-closed-tick');
    } catch (error: unknown) {
      const errorName = error instanceof Error ? error.name : 'UnknownError';
      log.error({ errorName }, 'sf-closed-failed');
    }
  };
  return [
    setInterval(
      skipOnWal(() => void step()),
      SF_CHECK_MS,
    ),
  ];
}
