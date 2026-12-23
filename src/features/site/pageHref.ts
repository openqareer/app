/**
 * B874: адрес ссылки на языке страницы. У русской он тот же; `null` — такой страницы на этом
 * языке ещё нет, и ссылку не рисуют. Появится страница в `translatedPaths` — появится и ссылка.
 */
import { authHrefFor } from '../../../shared/authLanguagePath';
import { chromeHref, pageSiteCode } from '../../../shared/publicSiteChrome';

/** Страница не на русском: сюда относятся только замены русских реалий и отсутствующих разделов. */
export function isAbroad(): boolean {
  return pageSiteCode() !== 'ru';
}

export function pageHref(href: string): string | null {
  const code = pageSiteCode();
  if (code === 'ru') return href;
  const at = href.search(/[?#]/u);
  const path = at < 0 ? href : href.slice(0, at);
  if (path === '/login' || path === '/signup') return authHrefFor(href, code);
  // `/#how` — блок главной, его разбирает `chromeHref`.
  if (at < 0 || path === '/') return chromeHref(href, code);
  const own = chromeHref(path, code);
  return own ? `${own}${href.slice(at)}` : null;
}
