import { legalPath, type LegalDocSlug } from '../../../shared/legalRegistry';
import { authLanguageForHtmlLang } from '../../../shared/authLanguagePath';
import { localizedPath } from '../../../shared/siteLanguages';

/** Адрес документа на языке страницы: на английской странице входа это `/en/legal/…`. */
export function legalHref(slug: LegalDocSlug): string {
  // Правовые тексты есть на русском и английском: страница на другом языке ведёт на английские.
  const translated =
    typeof document !== 'undefined' &&
    authLanguageForHtmlLang(document.documentElement.lang) !== undefined;
  return translated ? localizedPath(legalPath(slug), 'en') : legalPath(slug);
}
