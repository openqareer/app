/**
 * B874: адрес ссылки главной на языке страницы. У русской он тот же; `null` — такой страницы на
 * этом языке ещё нет, и ссылку не рисуют. Появится страница в `translatedPaths` — появится и ссылка.
 */
import { AUTH_PATHS, authHrefFor } from '../../../shared/authLanguagePath';
import { chromeHref, pageSiteCode } from '../../../shared/publicSiteChrome';
import { SOURCE_SITE_LANGUAGE } from '../../../shared/siteLanguages';

/** Страница на языке оригинала: её адреса ведёт маршрутизатор приложения. */
export function isSourcePage(): boolean {
  return pageSiteCode() === SOURCE_SITE_LANGUAGE;
}

export function pageHref(href: string): string | null {
  if (isSourcePage()) return href;
  const code = pageSiteCode();
  const [path = ''] = href.split('?');
  if (path === '/login' || path === '/signup') return authHrefFor(href, code);
  return chromeHref(href, code);
}

/**
 * Переход с главной. Вход и его экраны приложение открывает само на языке страницы; кабинет и
 * остальное на другом языке грузится заново: там словарь аккаунта и страницы сервера.
 */
export function openPage(path: string, onNavigate: (path: string) => void): void {
  if (isSourcePage() || AUTH_PATHS.includes(path.split('?')[0] ?? '')) onNavigate(path);
  else window.location.assign(path);
}
