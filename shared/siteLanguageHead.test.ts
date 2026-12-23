import { describe, expect, it } from 'vitest';
import { applyLanguageHead } from './siteLanguageHead';
import { SITE_LANGUAGES, type SiteLanguage } from './siteLanguages';
import { buildSitemapFiles } from '../server/seo/sitemapXml';

const PAGE =
  '<!doctype html><html lang="ru"><head><title>t</title>' +
  '<link rel="canonical" href="https://openqareer.com/tariffs">' +
  '<meta property="og:locale" content="ru_RU"></head><body></body></html>';

/** Только русский открыт. */
const CLOSED: readonly SiteLanguage[] = SITE_LANGUAGES.map((language) => ({
  ...language,
  open: language.code === 'ru',
}));

const withOpen = (...codes: string[]): readonly SiteLanguage[] =>
  CLOSED.map((language) =>
    codes.includes(language.code)
      ? { ...language, open: true, translatedPaths: ['/', '/tariffs', '/login'] }
      : language,
  );

describe('applyLanguageHead', () => {
  it('не меняет русскую страницу, пока другие языки закрыты', () => {
    expect(applyLanguageHead(PAGE, { path: '/tariffs', code: 'ru', languages: CLOSED })).toBe(PAGE);
  });

  it('закрытому языку ставит lang, canonical на себя и noindex без hreflang', () => {
    const html = applyLanguageHead(PAGE, { path: '/tariffs', code: 'de', languages: CLOSED });
    expect(html).toContain('<html lang="de"');
    expect(html).toContain('rel="canonical" href="https://openqareer.com/de/tariffs"');
    expect(html).toContain('content="de"');
    expect(html).toContain('noindex');
    expect(html).not.toContain('hreflang');
    expect(html.match(/rel="canonical"/gu)).toHaveLength(1);
  });

  it('переведённой странице ставит свой og:url', () => {
    const page = PAGE.replace('</head>', '<meta property="og:url" content="x"></head>');
    const html = applyLanguageHead(page, { path: '/tariffs', code: 'de' });
    expect(html).toContain('og:url" content="https://openqareer.com/de/tariffs"');
  });

  it('открытым языкам даёт взаимные hreflang на обеих сторонах', () => {
    const languages = withOpen('en');
    for (const code of ['ru', 'en'] as const) {
      const html = applyLanguageHead(PAGE, { path: '/tariffs', code, languages });
      expect(html).toContain('hreflang="ru" href="https://openqareer.com/tariffs"');
      expect(html).toContain('hreflang="en" href="https://openqareer.com/en/tariffs"');
      expect(html).toContain('hreflang="x-default" href="https://openqareer.com/en/tariffs"');
      expect(html).not.toContain('noindex');
    }
  });
});

describe('карта сайта по языкам', () => {
  const files = (languages?: readonly SiteLanguage[]) =>
    buildSitemapFiles({ listings: [], jobs: [], ...(languages ? { languages } : {}) });

  it('не выпускает файл, пока языки закрыты', () => {
    expect(files(CLOSED).map((item) => item.name)).not.toContain('languages-1.xml');
  });

  it('берёт открытые языки без входа и регистрации', () => {
    const file = files(withOpen('en')).find((item) => item.name === 'languages-1.xml');
    const paths = file?.urls?.map((url) => url.path) ?? [];
    expect(paths.filter((path) => !path.startsWith('/en/blog'))).toEqual(['/en', '/en/tariffs']);
  });
});
