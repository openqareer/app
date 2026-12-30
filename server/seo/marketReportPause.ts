/**
 * B1000: отчёт о рынке уступает карте сайта и сбросу WAL. Прод 29.12: сборка карт держала снимок
 * 12 минут, отчёт писал поверх неё, и WAL вырос с 1,5 до 3,3 ГБ уже при включённой паузе.
 * Ждёт только между порциями: снимка и транзакции у отчёта в этот момент нет.
 */
import { walPressureHigh } from '../maintenance/walPressure';

/** WAL проверяется раз в 15 с (`walCheckpointer`), чаще смотреть незачем. */
export const REPORT_PAUSE_POLL_MS = 5_000;
/**
 * Предел на весь запуск: ждущий отчёт занимает место длинных заданий (`heavyLane`). Сборка карт
 * идёт 12–23 минуты; час ожидания — это зависшая сборка или WAL, который не сбрасывается.
 */
export const REPORT_PAUSE_LIMIT_MS = 60 * 60_000;

type PauseReason = 'wal' | 'sitemaps';

/** Предел ожидания вышел: позиция сохранена, следующий запуск продолжит с неё. */
export class MarketReportPostponed extends Error {
  override readonly name = 'MarketReportPostponed';
  constructor(
    readonly reason: PauseReason,
    readonly waitedMs: number,
  ) {
    super(`market report waited ${waitedMs} ms: ${reason}`);
  }
}

/** Процесс останавливается: базу больше не трогать. */
export class MarketReportStopped extends Error {
  override readonly name = 'MarketReportStopped';
}

/** `save` зовётся один раз и только если ждать действительно придётся. */
export type ReportPause = (save?: () => void) => Promise<void>;

export interface ReportPauseOptions {
  readonly sitemapsRunning: () => boolean;
  readonly signal: AbortSignal;
  readonly log: { info(details: Record<string, unknown>, message: string): void };
}

/** Просыпается по таймеру или сразу по остановке. */
function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const wake = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', wake);
      resolve();
    };
    const timer = setTimeout(wake, ms);
    timer.unref();
    signal.addEventListener('abort', wake);
  });
}

/** Одна пауза на запуск отчёта: время всех ожиданий складывается. */
export function createReportPause(options: ReportPauseOptions): ReportPause {
  const { sitemapsRunning, signal, log } = options;
  let waitedMs = 0;
  const reasonNow = (): PauseReason | undefined => {
    if (signal.aborted) throw new MarketReportStopped('maintenance is stopping');
    if (sitemapsRunning()) return 'sitemaps';
    return walPressureHigh() ? 'wal' : undefined;
  };
  return async (save) => {
    let reason = reasonNow();
    if (!reason) return;
    save?.();
    log.info({ reason, waitedMs }, 'market-report-paused');
    while (reason) {
      if (waitedMs >= REPORT_PAUSE_LIMIT_MS) throw new MarketReportPostponed(reason, waitedMs);
      const since = Date.now();
      await sleep(REPORT_PAUSE_POLL_MS, signal);
      waitedMs += Date.now() - since;
      reason = reasonNow();
    }
    log.info({ waitedMs }, 'market-report-resumed');
  };
}
