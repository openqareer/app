import { legalPath, type LegalDocSlug } from '../../../shared/legalRegistry';
import { authLanguageForHtmlLang } from '../../../shared/authLanguagePath';
import { localizedPath } from '../../../shared/siteLanguages';
import { SITE_ORIGIN } from '../../../shared/siteOrigin';
import { isTauriEnvironment } from '../../services/desktop/desktopBridge';

/** Адрес документа на языке страницы: на английской странице входа это `/en/legal/…`. */
export function legalHref(slug: LegalDocSlug): string {
  // Правовые тексты есть на русском и английском: страница на другом языке ведёт на английские.
  const translated =
    typeof document !== 'undefined' &&
    authLanguageForHtmlLang(document.documentElement.lang) !== undefined;
  const path = translated ? localizedPath(legalPath(slug), 'en') : legalPath(slug);
  // B874: в приложении относительный адрес — `tauri://…`, такая ссылка никуда не открывается.
  return isTauriEnvironment() ? `${SITE_ORIGIN}${path}` : path;
}
