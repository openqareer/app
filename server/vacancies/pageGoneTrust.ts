import type { SourceObservations } from './sourceHealthVerdict';

/** B878: подтверждение, что площадка отвечает, действует не дольше. */
export const ALIVE_CONFIRMATION_MS = 3 * 86_400_000;
/** Открытая страница пишется в базу не чаще. */
export const OPEN_PAGE_SAVE_EVERY_MS = 3_600_000;

/** Что сообщают проверки страниц и что им разрешено. */
export interface PageEvidence {
  readonly opened: (sourceId: string, vacancyId: string, nowMs: number) => void;
  readonly mayRetire: (sourceId: string, vacancyId: string, nowMs: number) => boolean;
}

export const TRUST_EVERY_PAGE: PageEvidence = {
  opened: () => undefined,
  mayRetire: () => true,
};

/**
 * «Снята» по странице принимается, только если источник недавно подтвердил, что жив: удачным
 * чтением без неудачного после него или открытой страницей другой своей вакансии, увиденной
 * после последнего неудачного чтения. Иначе сбой площадки снял бы и открытые.
 */
export function confirmsAlive(
  observations: SourceObservations | undefined,
  vacancyId: string,
  nowMs: number,
): boolean {
  if (!observations) return false;
  const { lastReadingAt, lastReadingSucceeded, openPage } = observations;
  const recent = (at: string) => nowMs - Date.parse(at) <= ALIVE_CONFIRMATION_MS;
  if (lastReadingSucceeded === true && lastReadingAt && recent(lastReadingAt)) return true;
  if (!openPage || openPage.vacancyId === vacancyId || !recent(openPage.at)) return false;
  return (
    lastReadingSucceeded !== false || Date.parse(openPage.at) > Date.parse(lastReadingAt ?? '')
  );
}
