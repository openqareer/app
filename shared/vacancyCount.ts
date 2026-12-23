import { interfaceLocale } from './i18n/t';

/**
 * B890: the one way the site writes a vacancy, company or source count.
 * Exact, grouped by thousands with a no-break space (U+00A0) («1 993 764»), so the
 * landing, the catalog, «Вопросы» and llms.txt never show the same number rounded
 * differently.
 */
export function formatVacancyCount(value: number): string {
  return Math.trunc(value)
    .toLocaleString(interfaceLocale())
    .replace(/[\s\u202f]/gu, '\u00a0');
}
