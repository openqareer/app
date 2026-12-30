/**
 * B874/B885: статьи и материалы на других языках. Формат — тот же `Guide`, что у
 * русских, плюс язык. Адрес местный: `/<язык>/blog/<slug>` и
 * `/<язык>/guides/<slug>`, slug — на языке статьи, латиницей через дефис.
 *
 * Чтобы добавить статью: файл `shared/blog/<язык>/<имя>.ts` с `LocalizedGuide`
 * и строка в `LOCALIZED_ARTICLES`. Ссылки внутри статьи — на страницы, которые
 * есть на этом языке (`LOCALIZABLE_PATHS`) или на регистрацию; русские каталог,
 * зарплаты и инструменты из переведённой статьи не называются.
 */
import { EN_POSTS } from '../blog/en';
import { PT_BR_POSTS } from '../blog/pt-br';
import { ES_POSTS } from '../blog/es';
import { DE_POSTS } from '../blog/de';
import { FR_POSTS } from '../blog/fr';
import {
  localizedPath,
  openSiteLanguages,
  SITE_LANGUAGES,
  type SiteLanguage,
  type SiteLanguageCode,
} from '../siteLanguages';
import { EN_GUIDES } from './en';
import { PT_BR_GUIDES } from './pt-br';
import { ES_GUIDES } from './es';
import { DE_GUIDES } from './de';
import { FR_GUIDES } from './fr';
import type { Guide } from './types';

export type TranslatedLanguageCode = Exclude<SiteLanguageCode, 'ru'>;
export type ArticleKind = 'blog' | 'guides';

export interface LocalizedGuide extends Guide {
  readonly language: TranslatedLanguageCode;
  readonly kind: ArticleKind;
  /**
   * Slug русской статьи, если это та же статья для другого рынка: по нему
   * строятся взаимные `hreflang`. Переписанная под рынок или новая тема — без него.
   */
  readonly translationOf?: string;
}

export const LOCALIZED_ARTICLES: readonly LocalizedGuide[] = [
  ...EN_POSTS,
  ...PT_BR_POSTS,
  ...ES_POSTS,
  ...DE_POSTS,
  ...FR_POSTS,
  ...EN_GUIDES,
  ...PT_BR_GUIDES,
  ...ES_GUIDES,
  ...DE_GUIDES,
  ...FR_GUIDES,
];

export function localizedArticlePath(article: LocalizedGuide): string {
  return localizedPath(`/${article.kind}/${article.slug}`, article.language);
}

/** Статьи открытых языков: только они попадают в поиск и карту сайта. */
export function publishedLocalizedArticles(
  articles: readonly LocalizedGuide[] = LOCALIZED_ARTICLES,
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
): readonly LocalizedGuide[] {
  const open = new Set(openSiteLanguages(languages).map((language) => language.code));
  return articles.filter((article) => open.has(article.language));
}
