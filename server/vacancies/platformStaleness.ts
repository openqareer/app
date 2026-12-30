import type { SourceObservations } from './sourceHealthVerdict';

/** B886: площадка, не читавшаяся дольше, попадает в журнал обслуживания. */
export const STALE_PLATFORM_MS = 24 * 60 * 60_000;
/** Не чаще: такт идёт каждые секунды. */
export const STALE_REPORT_EVERY_MS = 60 * 60_000;

export interface StalePlatform {
  readonly sourceId: string;
  readonly name: string;
  /** Последнее чтение без ошибки; `null` — такого не было. */
  readonly lastReadAt: string | null;
}

/** Чтение без ошибки и без новых вакансий — тоже чтение. */
function lastSuccessfulReadAt(seen: SourceObservations): string | null {
  return (
    seen.lastSucceededReadingAt ??
    (seen.lastReadingSucceeded ? seen.lastReadingAt : null) ??
    seen.lastNonEmptyReadingAt
  );
}

/** Что писать в журнал сейчас; `undefined` — площадка читается или о ней уже писали. */
export function staleReading(
  seen: SourceObservations,
  nowMs: number,
): { readonly lastReadAt: string | null } | undefined {
  const lastReadAt = lastSuccessfulReadAt(seen);
  if (lastReadAt && nowMs - Date.parse(lastReadAt) <= STALE_PLATFORM_MS) return undefined;
  const reported = seen.staleReportedAt;
  if (reported && nowMs - Date.parse(reported) < STALE_REPORT_EVERY_MS) return undefined;
  return { lastReadAt };
}
