/**
 * B890: the one way the site writes a vacancy, company or source count.
 * Exact, grouped by thousands with a narrow no-break space («1 993 764»), so the
 * landing, the catalog, «Вопросы» and llms.txt never show the same number rounded
 * differently.
 */
export function formatVacancyCount(value: number): string {
  return Math.trunc(value).toLocaleString('ru-RU').replace(/\u00a0/gu, '\u202f');
}
