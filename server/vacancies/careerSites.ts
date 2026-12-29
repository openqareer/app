import { DEFAULT_CORPORATE_SOURCES } from './defaultCorporateSources';
import { closesByPageOnly } from './pageConfirmedRemoval';
import { isCareerPlugSource } from './redirectEvidence';

/**
 * B985: карьерный сайт отдаёт не обязательно весь список: из 20 снятых им вакансий 8 открывались.
 * Такое чтение только дополняет срез, а снимает вакансию ответ её страницы.
 */
const CAREER_SITE_IDS: ReadonlySet<string> = new Set(DEFAULT_CORPORATE_SOURCES.map(({ id }) => id));

export function isCareerSite(sourceId: string): boolean {
  return CAREER_SITE_IDS.has(sourceId);
}

/** Чтение этого источника только дополняет срез: снимает страница (B911, B985). */
export function addsOnly(sourceId: string): boolean {
  return closesByPageOnly(sourceId) || isCareerSite(sourceId) || isCareerPlugSource(sourceId);
}
