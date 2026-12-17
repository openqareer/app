import { describe, expect, it } from 'vitest';
import { publicPathViolation } from '../seoSlugPolicy';
import { SITE_LANGUAGES } from '../siteLanguages';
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

describe('статьи на других языках', () => {
  it('живут под префиксом языка с местным slug', () => {
    expect(localizedArticlePath(ARTICLE)).toBe('/de/blog/lebenslauf-schreiben');
  });

  it('не публикуются, пока язык закрыт', () => {
    expect(publishedLocalizedArticles([ARTICLE])).toEqual([]);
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
