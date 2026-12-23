import { AUTH_PATHS, authHrefFor } from '../../../shared/authLanguagePath';
import { chromeHref, pageSiteCode } from '../../../shared/publicSiteChrome';

/**
 * Адрес на языке страницы для ссылок внутри самой страницы; `null` — перевода ещё нет.
 * Правило то же, что у шапки и подвала (`chromeHref`); здесь добавлены только хвост адреса
 * (`?from=`, `#…`) и остальные страницы входа.
 */
function pageHref(path: string): string | null {
  const code = pageSiteCode();
  if (code === 'ru' || path.startsWith('/#')) return chromeHref(path, code);
  const cut = path.search(/[?#]/u);
  const bare = cut < 0 ? path : path.slice(0, cut);
  if (AUTH_PATHS.includes(bare)) return authHrefFor(path, code);
  const href = chromeHref(bare, code);
  return href === null ? null : `${href}${path.slice(bare.length)}`;
}

/** Адрес на языке страницы; пока перевода нет, остаётся русский. */
export function siteHref(path: string): string {
  return pageHref(path) ?? path;
}

/** Есть ли адрес на языке страницы: пункт без перевода на языковой странице не рисуется. */
export function hasTranslation(path: string): boolean {
  return pageHref(path) !== null;
}
