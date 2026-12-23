import { describe, expect, it } from 'vitest';
import { buildSitemapFiles } from '../server/seo/sitemapXml';
import { LOCALIZED_ARTICLES, localizedArticlePath } from './guides/localized';
import { applyLanguageHead } from './siteLanguageHead';
import {
  alternateLinks,
  CATALOG_LIST_PATHS,
  CATALOG_ROOT_PATH,
  openSiteLanguages,
  siteLanguage,
} from './siteLanguages';

// B874: the site is open to search in six languages; the cabinet is released separately.
const PAGE =
  '<!doctype html><html lang="ru"><head><title>t</title>' +
  '<link rel="canonical" href="https://openqareer.com/tariffs"></head><body></body></html>';

const TRANSLATED = ['en', 'de', 'es', 'pt-br', 'fr'] as const;

describe('open languages', () => {
  it('opens all six', () => {
    expect(openSiteLanguages().map((language) => language.code)).toEqual(['ru', ...TRANSLATED]);
  });

  it('pairs every translated page across all languages, x-default is English', () => {
    // Каталог вакансий связывает только языковые корни: его проверяет siteLanguages.test.
    const paired = siteLanguage('de').translatedPaths.filter(
      (path) => !path.startsWith(CATALOG_ROOT_PATH),
    );
    for (const path of paired) {
      const at = (code: string) => (path === '/' ? `/${code}` : `/${code}${path}`);
      // B919: калькулятор открыт только там, где есть расчёт для страны языка.
      const languages = path === '/tools/salary-calculator' ? (['en', 'de'] as const) : TRANSLATED;
      expect(alternateLinks(path)).toEqual([
        { hreflang: 'ru', path },
        ...languages.map((code) => ({ hreflang: siteLanguage(code).htmlLang, path: at(code) })),
        { hreflang: 'x-default', path: at('en') },
      ]);
    }
  });

  it('keeps the legal pages paired in Russian and English only', () => {
    expect(alternateLinks('/legal/terms').map((link) => link.hreflang)).toEqual([
      'ru',
      'en',
      'x-default',
    ]);
  });

  it('keeps sign-in and sign-up out of pairs and out of the sitemap', () => {
    expect(alternateLinks('/login')).toEqual([]);
    expect(alternateLinks('/signup')).toEqual([]);
    const paths = urls();
    expect(paths.some((path) => /\/(login|signup)$/u.test(path))).toBe(false);
  });

  it('lists every translated page and article in the sitemap', () => {
    const paths = urls();
    for (const code of TRANSLATED) {
      // Списки каталога открываются, но в поиск не идут (B918).
      const listed = siteLanguage(code).translatedPaths.filter(
        (path) => !CATALOG_LIST_PATHS.includes(path),
      );
      for (const path of listed) {
        expect(paths).toContain(path === '/' ? `/${code}` : `/${code}${path}`);
      }
      expect(paths).toContain(`/${code}/blog`);
      const articles = LOCALIZED_ARTICLES.filter((article) => article.language === code);
      expect(articles.length).toBeGreaterThan(0);
      for (const article of articles) expect(paths).toContain(localizedArticlePath(article));
    }
    expect(paths.some((path) => /^\/(de|es|pt-br|fr)\/legal\//u.test(path))).toBe(false);
  });

  it('gives every translated page its own canonical and no noindex', () => {
    for (const code of TRANSLATED) {
      const html = applyLanguageHead(PAGE, { path: '/tariffs', code });
      expect(html).toContain(`rel="canonical" href="https://openqareer.com/${code}/tariffs"`);
      expect(html).toContain(`<html lang="${siteLanguage(code).htmlLang}"`);
      expect(html).not.toContain('noindex');
    }
  });
});

function urls(): string[] {
  const file = buildSitemapFiles({ listings: [], jobs: [] }).find(
    (item) => item.name === 'languages-1.xml',
  );
  return file?.urls?.map((url) => url.path) ?? [];
}
