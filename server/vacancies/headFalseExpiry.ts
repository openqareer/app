/**
 * B878: pinpoint, paylocity и talentlyft отвечают на HEAD 404, а на GET открытой
 * вакансии — 200. До PR с перепроверкой GET проверка ссылок снимала открытые.
 * Такие снятия чистка не берёт, пока вакансию не переспросят: перепроверка либо
 * открывает её заново, либо ставит свежую дату снятия.
 */
export const LYING_HEAD_PREFIXES = ['ats-pinpoint-', 'ats-paylocity-', 'ats-talentlyft-'] as const;
/** С этой даты на проде снимают уже с перепроверкой страницы (с запасом на выкатку). */
export const HEAD_TRUSTED_SINCE = '2026-12-20T00:00:00.000Z';

export function isUnverifiedHeadExpiry(vacancyId: string, expiredAt: string): boolean {
  return (
    expiredAt < HEAD_TRUSTED_SINCE &&
    LYING_HEAD_PREFIXES.some((prefix) => vacancyId.startsWith(prefix))
  );
}

/**
 * B878 22.12: снятиям этих источников пока нельзя верить. У darktrace и accenture адрес вакансии
 * собран без имени доски Workday и всегда 404, а открытые вакансии сняты (проверено на JR101853);
 * iCIMS (freehire) проверить нечем. Чистка их не берёт при любой дате снятия, пока не перепроверим.
 * Доски `ats-icims-`: площадка отключена с 17.12; после первого удачного чтения снятия времён
 * сбоя выглядели бы доверенными, а списка открытых среди них нет.
 */
export const HELD_BACK_PREFIXES = [
  'src-darktrace-ai:',
  'src-accenture:',
  'src-fh-icims-',
  'ats-icims-',
] as const;

export const isHeldBackFromPurge = (vacancyId: string): boolean =>
  HELD_BACK_PREFIXES.some((prefix) => vacancyId.startsWith(prefix));

/**
 * B878 22.12: доска Workday за сайтом компании читается только первыми 20, поэтому
 * ошибочно снятая 21-я сама не откроется, а опрос источника всё равно «удачный».
 * Снять удержание можно, когда доска читается целиком (B886).
 */
export const isUnreadWorkdaySite = (sourceId: string, url: string): boolean =>
  !sourceId.startsWith('ats-') && url.includes('.myworkdayjobs.com/');
