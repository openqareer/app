/** B888: the fixed links of the «Вакансии» block of the landing. Counts are read live, never printed here. */
export const HOME_VACANCY_CITIES: readonly (readonly [string, string])[] = [
  ['remote', 'Удалённо'],
  ['dubai', 'Дубай'],
  ['moscow', 'Москва'],
  ['saint-petersburg', 'Санкт-Петербург'],
  ['tashkent', 'Ташкент'],
];

/** Roles of the second list; every one is a list of {@link HOME_VACANCY_ROLE_PLACE}. */
export const HOME_VACANCY_ROLES: readonly (readonly [string, string])[] = [
  ['principal-accountant', 'Главный бухгалтер'],
  ['accountant', 'Бухгалтер'],
  ['analitik-1c', 'Аналитик 1С'],
  ['programmist-1c', 'Программист 1С'],
  ['lawyer', 'Юрист'],
];

export const HOME_VACANCY_ROLE_PLACE = 'moscow';

/** Key of a place + role pair in the counts answer. */
export function homePairKey(place: string, role: string): string {
  return `${place}/${role}`;
}

export interface HomeVacancyCounts {
  /** place slug -> vacancies */
  readonly cities: Readonly<Record<string, number>>;
  /** `place/role` -> vacancies */
  readonly pairs: Readonly<Record<string, number>>;
}
