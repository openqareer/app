/**
 * B874: адрес ссылки главной на языке страницы. У русской он тот же; `null` — такой страницы на
 * этом языке ещё нет, и ссылку не рисуют. Появится страница в `translatedPaths` — появится и ссылка.
 */
import { authHrefFor } from '../../../shared/authLanguagePath';
import { chromeHref, pageSiteCode } from '../../../shared/publicSiteChrome';

export function pageHref(href: string): string | null {
  const code = pageSiteCode();
  if (code === 'ru') return href;
  const [path = ''] = href.split('?');
  if (path === '/login' || path === '/signup') return authHrefFor(href, code);
  return chromeHref(href, code);
}
