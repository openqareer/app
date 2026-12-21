/** Адреса переведённых статей без реестра статей: нужны и обслуживанию, где самих статей нет (B901). */
import {
  localizedPath,
  openSiteLanguages,
  SITE_LANGUAGES,
  type SiteLanguage,
} from '../siteLanguages';

export interface LocalizedArticleRef {
  readonly language: string;
  readonly kind: string;
  readonly slug: string;
}

/** Адреса статей и их разделов на языке, без префикса: `/blog`, `/blog/<slug>`. */
export function articleRoutesOf(
  code: string,
  articles: readonly LocalizedArticleRef[],
): readonly string[] {
  const own = articles.filter((article) => article.language === code);
  const hubs = [...new Set(own.map((article) => `/${article.kind}`))];
  return [...hubs, ...own.map((article) => `/${article.kind}/${article.slug}`)];
}

/** Статьи открытых языков и их разделы для карты сайта. */
export function articleSitemapPathsOf(
  articles: readonly LocalizedArticleRef[],
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
): readonly string[] {
  return openSiteLanguages(languages).flatMap((language) =>
    language.code === 'ru'
      ? []
      : articleRoutesOf(language.code, articles).map((path) => localizedPath(path, language.code)),
  );
}
