/**
 * B918: ссылки каталога на остальной сайт. На русском адрес прежний. На другом языке — страница
 * этого языка, а если перевода нет, ссылки нет: она появится, когда путь добавят в
 * `shared/siteLanguages`.
 */
import { authHrefFor } from '../../shared/authLanguagePath';
import { interfaceLocale } from '../../shared/i18n/t';
import { localizedPath, siteLanguage } from '../../shared/siteLanguages';
import type { CatalogLanguage } from './catalogLanguageRegions';

/** Язык запроса, если он не русский. */
export function catalogLanguage(): CatalogLanguage | null {
  const locale = interfaceLocale();
  if (locale.startsWith('ru')) return null;
  return locale === 'pt-BR' ? 'pt-br' : (locale.slice(0, 2) as CatalogLanguage);
}

export function siteHref(path: string): string | null {
  const code = catalogLanguage();
  if (!code) return path;
  const [page = path] = path.split('?');
  if (page === '/signup') return authHrefFor(path, code);
  return siteLanguage(code).translatedPaths.includes(page) ? localizedPath(path, code) : null;
}
