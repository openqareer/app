import type { SiteLanguageCode } from './siteLanguages';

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

/**
 * B874: города главной на других языках, по слагам каталога этого языка (B918). Это имена
 * собственные на языке страницы, в словарь они не идут. Первые пять в левую колонку.
 */
export const LANGUAGE_HOME_CITIES: Readonly<
  Record<Exclude<SiteLanguageCode, 'ru'>, readonly (readonly [string, string])[]>
> = {
  en: [
    ['remote', 'Remote'],
    ['new-york', 'New York'],
    ['london', 'London'],
    ['san-francisco', 'San Francisco'],
    ['chicago', 'Chicago'],
    ['toronto', 'Toronto'],
    ['austin', 'Austin'],
    ['boston', 'Boston'],
    ['dublin', 'Dublin'],
    ['sydney', 'Sydney'],
  ],
  de: [
    ['remote', 'Remote'],
    ['berlin', 'Berlin'],
    ['munich', 'München'],
    ['hamburg', 'Hamburg'],
    ['frankfurt-am-main', 'Frankfurt am Main'],
    ['cologne', 'Köln'],
    ['stuttgart', 'Stuttgart'],
    ['vienna', 'Wien'],
    ['zurich', 'Zürich'],
    ['dusseldorf', 'Düsseldorf'],
  ],
  es: [
    ['remote', 'Remoto'],
    ['madrid', 'Madrid'],
    ['barcelona', 'Barcelona'],
    ['mexico-city', 'Ciudad de México'],
    ['buenos-aires', 'Buenos Aires'],
    ['bogota', 'Bogotá'],
    ['lima', 'Lima'],
    ['santiago', 'Santiago de Chile'],
    ['monterrey', 'Monterrey'],
    ['valencia', 'Valencia'],
  ],
  'pt-br': [
    ['remote', 'Remoto'],
    ['sao-paulo', 'São Paulo'],
    ['rio-de-janeiro', 'Rio de Janeiro'],
    ['belo-horizonte', 'Belo Horizonte'],
    ['curitiba', 'Curitiba'],
    ['porto-alegre', 'Porto Alegre'],
    ['campinas', 'Campinas'],
    ['brasilia', 'Brasília'],
    ['recife', 'Recife'],
    ['lisbon', 'Lisboa'],
  ],
  fr: [
    ['remote', 'Télétravail'],
    ['paris', 'Paris'],
    ['lyon', 'Lyon'],
    ['montreal', 'Montréal'],
    ['brussels', 'Bruxelles'],
    ['toulouse', 'Toulouse'],
    ['geneva', 'Genève'],
    ['marseille', 'Marseille'],
    ['nantes', 'Nantes'],
    ['bordeaux', 'Bordeaux'],
  ],
};
