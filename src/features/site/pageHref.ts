/**
 * B874: адрес ссылки на языке страницы. У русской он тот же; `null` — такой страницы на этом
 * языке ещё нет, и ссылку не рисуют. Появится страница в `translatedPaths` — появится и ссылка.
 */
import { AUTH_PATHS, authHrefFor } from '../../../shared/authLanguagePath';
import { chromeHref, pageSiteCode } from '../../../shared/publicSiteChrome';
import { SOURCE_SITE_LANGUAGE } from '../../../shared/siteLanguages';

/** Страница на языке оригинала: её адреса ведёт маршрутизатор приложения. */
export function isSourcePage(): boolean {
  return pageSiteCode() === SOURCE_SITE_LANGUAGE;
}

/** Страница не на русском: сюда относятся только замены русских реалий и отсутствующих разделов. */
export function isAbroad(): boolean {
  return !isSourcePage();
}

export function pageHref(href: string): string | null {
  if (isSourcePage()) return href;
  const code = pageSiteCode();
  const at = href.search(/[?#]/u);
  const path = at < 0 ? href : href.slice(0, at);
  if (path === '/login' || path === '/signup') return authHrefFor(href, code);
  // `/#how` — блок главной, его разбирает `chromeHref`.
  if (at < 0 || path === '/') return chromeHref(href, code);
  const own = chromeHref(path, code);
  return own ? `${own}${href.slice(at)}` : null;
}

/**
 * Переход с главной. Вход и его экраны приложение открывает само на языке страницы; кабинет и
 * остальное на другом языке грузится заново: там словарь аккаунта и страницы сервера.
 */
export function openPage(path: string, onNavigate: (path: string) => void): void {
  if (isSourcePage() || AUTH_PATHS.includes(path.split('?')[0] ?? '')) onNavigate(path);
  else window.location.assign(path);
}
