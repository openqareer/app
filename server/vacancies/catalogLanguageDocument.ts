/**
 * B918: страница каталога другого языка из того же документа, что и русская: адреса каталога
 * получают префикс языка, переключатель ведёт на пару этой страницы, а в поиск идёт только корень.
 */
import { renderLanguageSwitcherHtml } from '../../shared/publicSiteChrome';
import { CATALOG_ROOT_PATH, localizedPath, SITE_LANGUAGES } from '../../shared/siteLanguages';
import { applyLanguageHead } from '../../shared/siteLanguageHead';
import type { CatalogLanguage } from './catalogLanguageRegions';

export interface LanguageDocumentOptions {
  readonly code: CatalogLanguage;
  /** Первая страница корня каталога: она одна открыта поиску. */
  readonly indexed: boolean;
  /** Адрес этой же страницы на других языках по `htmlLang`; без пары — корень языка. */
  readonly pairs?: Readonly<Record<string, string>>;
}

const NOINDEX = '<meta name="robots" content="noindex, follow">';
const CATALOG_URL =
  /(href="|action="|&quot;|"url":"|"item":"|https:\/\/openqareer\.com)\/vacancies(?=[/?#"&]|$)/gu;
const SWITCHER =
  /<details class="ps-lang is-bar"[\s\S]*?<\/details>(?:<script src="\/assets\/oq-lang-1\.js" defer><\/script>)?/u;

function switcher(options: LanguageDocumentOptions): string {
  const html = renderLanguageSwitcherHtml(
    SITE_LANGUAGES,
    localizedPath(CATALOG_ROOT_PATH, options.code),
  );
  return html.replace(/<a href="([^"]*)" lang="([^"]+)"/gu, (link, _href, lang: string) => {
    const pair = options.pairs?.[lang];
    return pair ? `<a href="${pair}" lang="${lang}"` : link;
  });
}

export function languageDocument(html: string, options: LanguageDocumentOptions): string {
  const own = html
    .replace(CATALOG_URL, (_match, lead: string) => `${lead}/${options.code}/vacancies`)
    .replace(SWITCHER, () => switcher(options));
  if (options.indexed) {
    return applyLanguageHead(own, { path: CATALOG_ROOT_PATH, code: options.code });
  }
  if (own.includes('<meta name="robots"')) return own;
  return own.replace('</head>', () => `${NOINDEX}</head>`);
}
