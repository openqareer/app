import { describe, expect, it } from 'vitest';
import { publicPathViolation } from '../seoSlugPolicy';
import { SITE_LANGUAGES } from '../siteLanguages';
import { articleAlternates } from './localizedRoutes';
import {
  LOCALIZED_ARTICLES,
  localizedArticlePath,
  publishedLocalizedArticles,
  type LocalizedGuide,
} from './localized';

const ARTICLE = {
  language: 'de',
  kind: 'blog',
  slug: 'lebenslauf-schreiben',
} as LocalizedGuide;

/** Только русский открыт. */
const CLOSED = SITE_LANGUAGES.map((language) => ({ ...language, open: language.code === 'ru' }));

describe('статьи на других языках', () => {
  it('живут под префиксом языка с местным slug', () => {
    expect(localizedArticlePath(ARTICLE)).toBe('/de/blog/lebenslauf-schreiben');
  });

  it('не публикуются, пока язык закрыт', () => {
    expect(publishedLocalizedArticles([ARTICLE], CLOSED)).toEqual([]);
    const open = SITE_LANGUAGES.map((language) => ({ ...language, open: true }));
    expect(publishedLocalizedArticles([ARTICLE], open)).toEqual([ARTICLE]);
  });

  it('держат правило адресов', () => {
    for (const article of LOCALIZED_ARTICLES) {
      expect(article.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/u);
      expect(publicPathViolation(localizedArticlePath(article))).toBeFalsy();
    }
  });
});

describe('пары языков статьи', () => {
  const article = {
    language: 'en',
    kind: 'blog',
    slug: 'ghost-jobs',
    translationOf: 'ghost-vacancies',
  } as LocalizedGuide;
  const open = SITE_LANGUAGES.map((language) => ({ ...language, open: true }));

  it('нет, пока язык закрыт', () => {
    expect(articleAlternates('/blog/ghost-vacancies', [article], CLOSED)).toEqual([]);
  });

  it('связывает статью с русской по translationOf, а раздел с разделом', () => {
    expect(articleAlternates('/blog/ghost-vacancies', [article], open)).toEqual([
      { hreflang: 'ru', path: '/blog/ghost-vacancies' },
      { hreflang: 'en', path: '/en/blog/ghost-jobs' },
      { hreflang: 'x-default', path: '/en/blog/ghost-jobs' },
    ]);
    expect(articleAlternates('/blog', [article], open)[1]).toEqual({
      hreflang: 'en',
      path: '/en/blog',
    });
  });
});
