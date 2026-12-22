import type { UnifiedVacancy } from '../domain/unifiedVacancy';

/** Вакансии из чтения, где список длиннее прочитанного. */
const partial = new WeakSet<UnifiedVacancy>();

/** Чтение неполное: «нет в улове» не значит «снята», такой улов только дополняет срез. */
export function markPartialReading(
  vacancies: readonly UnifiedVacancy[],
): readonly UnifiedVacancy[] {
  for (const vacancy of vacancies) partial.add(vacancy);
  return vacancies;
}

export const isPartialReading = (vacancies: readonly UnifiedVacancy[]): boolean =>
  vacancies.some((vacancy) => partial.has(vacancy));
