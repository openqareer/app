import { describe, expect, it } from 'vitest';
import { buildSitemapFiles } from '../server/seo/sitemapXml';
import { LOCALIZED_ARTICLES, localizedArticlePath } from './guides/localized';
import { applyLanguageHead } from './siteLanguageHead';
import { alternateLinks, openSiteLanguages, siteLanguage } from './siteLanguages';

// B874: English is open to search; de, es, pt-BR and fr stay closed until their pages exist.
const PAGE =
  '<!doctype html><html lang="ru"><head><title>t</title>' +
  '<link rel="canonical" href="https://openqareer.com/tariffs"></head><body></body></html>';

describe('English is open', () => {
  it('opens only ru and en', () => {
    expect(openSiteLanguages().map((language) => language.code)).toEqual(['ru', 'en']);
    for (const code of ['de', 'es', 'pt-br', 'fr'] as const) {
      expect(siteLanguage(code).open).toBe(false);
    }
  });

  it('pairs every translated page with its Russian one, x-default is English', () => {
    for (const path of siteLanguage('en').translatedPaths) {
      expect(alternateLinks(path)).toEqual([
        { hreflang: 'ru', path },
        { hreflang: 'en', path: path === '/' ? '/en' : `/en${path}` },
        { hreflang: 'x-default', path: path === '/' ? '/en' : `/en${path}` },
      ]);
    }
  });

  it('keeps sign-in and sign-up out of pairs and out of the sitemap', () => {
    expect(alternateLinks('/login')).toEqual([]);
    expect(alternateLinks('/signup')).toEqual([]);
    const paths = urls();
    expect(paths.some((path) => /\/(login|signup)$/u.test(path))).toBe(false);
  });

  it('lists the English pages and every English article in the sitemap', () => {
    const paths = urls();
    for (const path of siteLanguage('en').translatedPaths) {
      expect(paths).toContain(path === '/' ? '/en' : `/en${path}`);
    }
    expect(paths).toContain('/en/blog');
    const english = LOCALIZED_ARTICLES.filter((article) => article.language === 'en');
    expect(english.length).toBeGreaterThan(0);
    for (const article of english) expect(paths).toContain(localizedArticlePath(article));
    expect(paths.some((path) => /^\/(de|es|pt-br|fr)(\/|$)/u.test(path))).toBe(false);
  });

  it('gives an English page its own canonical and no noindex', () => {
    const html = applyLanguageHead(PAGE, { path: '/tariffs', code: 'en' });
    expect(html).toContain('rel="canonical" href="https://openqareer.com/en/tariffs"');
    expect(html).toContain('<html lang="en"');
    expect(html).not.toContain('noindex');
  });

  it('keeps a still closed language noindex without pairs', () => {
    const html = applyLanguageHead(PAGE, { path: '/tariffs', code: 'de' });
    expect(html).toContain('noindex');
    expect(html).not.toContain('hreflang="de"');
  });
});

function urls(): string[] {
  const file = buildSitemapFiles({ listings: [], jobs: [] }).find(
    (item) => item.name === 'languages-1.xml',
  );
  return file?.urls?.map((url) => url.path) ?? [];
}
