/** B874: адреса переведённых статей, их разделов и пары языков для поиска. */
import {
  localizedPath,
  openSiteLanguages,
  SITE_LANGUAGES,
  type SiteLanguage,
} from '../siteLanguages';
import { SITE_ORIGIN } from '../siteOrigin';
import { LOCALIZED_ARTICLES, type LocalizedGuide, type TranslatedLanguageCode } from './localized';

/** Адреса статей и их разделов на языке, без префикса: `/blog`, `/blog/<slug>`. */
export function localizedArticleRoutes(
  code: TranslatedLanguageCode,
  articles: readonly LocalizedGuide[] = LOCALIZED_ARTICLES,
): readonly string[] {
  const own = articles.filter((article) => article.language === code);
  const hubs = [...new Set(own.map((article) => `/${article.kind}`))];
  return [...hubs, ...own.map((article) => `/${article.kind}/${article.slug}`)];
}

/** Статьи открытых языков и их разделы для карты сайта. */
export function localizedArticleSitemapPaths(
  articles: readonly LocalizedGuide[] = LOCALIZED_ARTICLES,
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
): readonly string[] {
  return openSiteLanguages(languages).flatMap((language) =>
    language.code === 'ru'
      ? []
      : localizedArticleRoutes(language.code, articles).map((path) =>
          localizedPath(path, language.code),
        ),
  );
}

/**
 * Взаимные `hreflang` статьи или раздела: пара — русский адрес и статьи, у
 * которых он назван в `translationOf`. Пусто, пока открытой пары нет.
 */
export function articleAlternates(
  russianPath: string,
  articles: readonly LocalizedGuide[] = LOCALIZED_ARTICLES,
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
): readonly { readonly hreflang: string; readonly path: string }[] {
  const [, kind, slug] = russianPath.split('/');
  const pairs = openSiteLanguages(languages).flatMap((language) => {
    const match = articles.find(
      (article) =>
        article.language === language.code &&
        article.kind === kind &&
        (slug === undefined || article.translationOf === slug),
    );
    if (!match) return [];
    const path = slug === undefined ? `/${match.kind}` : `/${match.kind}/${match.slug}`;
    return [{ hreflang: language.htmlLang, path: localizedPath(path, language.code) }];
  });
  if (pairs.length === 0) return [];
  const fallback = pairs.find((link) => link.hreflang === 'en');
  return [
    { hreflang: 'ru', path: russianPath },
    ...pairs,
    ...(fallback ? [{ hreflang: 'x-default', path: fallback.path }] : []),
  ];
}

export function articleAlternateTags(
  russianPath: string,
  articles: readonly LocalizedGuide[] = LOCALIZED_ARTICLES,
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
): string {
  return articleAlternates(russianPath, articles, languages)
    .map(
      (link) =>
        `<link rel="alternate" hreflang="${link.hreflang}" href="${SITE_ORIGIN}${link.path}">`,
    )
    .join('');
}
