/**
 * B874: поисковые теги страницы по языкам — `html lang`, canonical на себя,
 * взаимные hreflang и `noindex` для закрытого языка. Заголовок и описание на
 * языке ставит пререндер до этого вызова. Русская страница без открытой пары
 * остаётся байт в байт прежней.
 */
import {
  alternateLinks,
  localizedPath,
  siteLanguage,
  SITE_LANGUAGES,
  SOURCE_SITE_LANGUAGE,
  type SiteLanguage,
  type SiteLanguageCode,
} from './siteLanguages';
import { SITE_ORIGIN } from './siteOrigin';

export interface LanguagePage {
  /** Русский адрес страницы. */
  readonly path: string;
  readonly code: SiteLanguageCode;
  readonly languages?: readonly SiteLanguage[];
}

function hreflangTags(path: string, languages: readonly SiteLanguage[]): string {
  return alternateLinks(path, languages)
    .map(
      (link) =>
        `<link rel="alternate" hreflang="${link.hreflang}" href="${SITE_ORIGIN}${link.path}">`,
    )
    .join('');
}

function translatedHead(html: string, page: LanguagePage, language: SiteLanguage): string {
  const url = `${SITE_ORIGIN}${localizedPath(page.path, page.code)}`;
  const withoutCanonical = html.replace(/<link rel="canonical"[^>]*>/u, '');
  const robots = language.open || /<meta name="robots"/u.test(html) ? '' : ROBOTS_CLOSED;
  return withoutCanonical
    .replace(/(<meta property="og:url" content=")[^"]*/u, `$1${url}`)
    .replace(/<html lang="[^"]*"/u, `<html lang="${language.htmlLang}"`)
    .replace(
      /(<meta property="og:locale" content=")[^"]*/u,
      `$1${language.htmlLang.replace('-', '_')}`,
    )
    .replace('</head>', () => `<link rel="canonical" href="${url}">${robots}</head>`);
}

const ROBOTS_CLOSED = '<meta name="robots" content="noindex, follow">';

export function applyLanguageHead(html: string, page: LanguagePage): string {
  const languages = page.languages ?? SITE_LANGUAGES;
  const language = siteLanguage(page.code, languages);
  const own = page.code === SOURCE_SITE_LANGUAGE ? html : translatedHead(html, page, language);
  const links = language.open ? hreflangTags(page.path, languages) : '';
  return links ? own.replace('</head>', () => `${links}</head>`) : own;
}
