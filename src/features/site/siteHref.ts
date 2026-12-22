import { AUTH_PATHS, authHrefFor } from '../../../shared/authLanguagePath';
import { interfaceLanguage } from '../../../shared/i18n/t';
import {
  localizedPath,
  siteCodeForHtmlLang,
  siteLanguage,
  SOURCE_SITE_LANGUAGE,
  type SiteLanguageCode,
} from '../../../shared/siteLanguages';

/** Язык сайта, на котором сейчас рисуется страница. */
export function currentSiteCode(): SiteLanguageCode {
  return siteCodeForHtmlLang(interfaceLanguage());
}

/** Адрес на языке страницы; пока перевода нет, остаётся русский. */
export function siteHref(path: string): string {
  const code = currentSiteCode();
  if (code === SOURCE_SITE_LANGUAGE) return path;
  const cut = path.search(/[?#]/u);
  const bare = cut < 0 ? path : path.slice(0, cut);
  // Вход и регистрация переведены, но в списке страниц сайта их нет: они не для поиска.
  if (AUTH_PATHS.includes(bare)) return authHrefFor(path, code);
  if (!siteLanguage(code).translatedPaths.includes(bare)) return path;
  return `${localizedPath(bare, code)}${path.slice(bare.length)}`;
}

/** Есть ли адрес на языке страницы: пункт без перевода на языковой странице не рисуется. */
export function hasTranslation(path: string): boolean {
  return currentSiteCode() === SOURCE_SITE_LANGUAGE || siteHref(path) !== path;
}
