import { legalPath, type LegalDocSlug } from '../../../shared/legalRegistry';
import { localizedPath } from '../../../shared/siteLanguages';

/** Адрес документа на языке страницы: на английской странице входа это `/en/legal/…`. */
export function legalHref(slug: LegalDocSlug): string {
  const english = typeof document !== 'undefined' && document.documentElement.lang === 'en';
  return english ? localizedPath(legalPath(slug), 'en') : legalPath(slug);
}
