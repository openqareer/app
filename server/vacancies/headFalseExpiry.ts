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
