import { AUTH_PATHS, authHrefFor } from '../../../shared/authLanguagePath';
import { interfaceLocale } from '../../../shared/i18n/t';
import {
  localizedPath,
  siteLanguage,
  SITE_LANGUAGES,
  SOURCE_SITE_LANGUAGE,
  type SiteLanguageCode,
} from '../../../shared/siteLanguages';

/** Язык сайта, на котором сейчас рисуется страница: по записи чисел интерфейса. */
export function currentSiteCode(): SiteLanguageCode {
  const locale = interfaceLocale().toLowerCase();
  if (locale.startsWith('ru')) return SOURCE_SITE_LANGUAGE;
  const match = SITE_LANGUAGES.find(
    (language) => language.code !== SOURCE_SITE_LANGUAGE && locale.startsWith(language.code),
  );
  return match?.code ?? SOURCE_SITE_LANGUAGE;
}

/** Адрес на языке страницы; пока перевода нет, остаётся русский. */
export function siteHref(path: string): string {
  const code = currentSiteCode();
  const [bare = path, suffix = ''] = path.split(/(?=[?#])/u);
  if (code === SOURCE_SITE_LANGUAGE) return path;
  // Вход и регистрация переведены, но в списке страниц сайта их нет: они не для поиска.
  if (AUTH_PATHS.includes(bare)) return authHrefFor(path, code);
  if (!siteLanguage(code).translatedPaths.includes(bare)) return path;
  return `${localizedPath(bare, code)}${suffix}`;
}
