import type { VacancySourceConfig } from '../domain/unifiedVacancy';

/**
 * B985: эти площадки читаются одним ответом из последних записей (замер 27.12: arbeitnow 300 —
 * продолжение есть, но его не читаем; jobicy 50, remoteok 100, workingnomads 35, remotive 11;
 * у YC видны только открытые страницы). Чтение считалось полным и снимало всё, что выпало из
 * окна: за два дня около тысячи вакансий. Bayt здесь нет: на пределе страниц он сам частичный.
 */
const WINDOW_SOURCE_IDS: ReadonlySet<string> = new Set([
  'src-arbeitnow',
  'src-jobicy',
  'src-remoteok',
  'src-workingnomads',
  'remotive',
  'src-yc-work-at-startup',
]);

/** RSS и веб-страница канала Telegram — всегда лента последних записей. */
export function readsWindowOnly(source: Pick<VacancySourceConfig, 'id' | 'type'>): boolean {
  return source.type === 'rss' || source.type === 'telegram' || WINDOW_SOURCE_IDS.has(source.id);
}
