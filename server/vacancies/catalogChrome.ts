/**
 * Шапка, полоса тарифов и подвал публичного каталога (B535, B569). Каталог
 * отдаётся сервером без бандла; списки ссылок общие с React-страницами и лежат
 * в shared/publicSiteChrome.ts, `publicSiteChrome.test.ts` держит их равными.
 */
import {
  brandLabel,
  chromeHomeHref,
  renderChromeFooterHtml,
  renderChromeHeaderHtml,
  renderPlanBarHtml,
} from '../../shared/publicSiteChrome';

const brand = (): string =>
  `<a class="ps-brand" href="${chromeHomeHref()}" aria-label="${brandLabel()}"><span class="brand-lockup">` +
  '<img src="/favicon.svg" width="26" height="26" alt="">' +
  '<span class="brand-lockup-word">open<span class="brand-lockup-qareer">qareer</span></span>' +
  '</span></a>';

/** `page` — адрес страницы и её пары для переключателя языка. */
export function catalogChromeHeader(page?: Parameters<typeof renderChromeHeaderHtml>[2]): string {
  return renderChromeHeaderHtml(brand(), 'vacancies', page);
}

export function catalogChromeFooter(): string {
  return renderPlanBarHtml() + renderChromeFooterHtml(brand(), new Date().getFullYear());
}
