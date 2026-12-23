import { describe, expect, it } from 'vitest';
import {
  alternateLinks,
  localizedPath,
  localizedSitemapPaths,
  openSiteLanguages,
  SITE_LANGUAGES,
  russianAliasTarget,
  splitSitePath,
  suggestedLanguage,
  homeRedirectPath,
  switchTarget,
  type SiteLanguage,
} from './siteLanguages';

/** Все языки открыты и переведены: состояние, к которому ведёт B874. */
const ALL: readonly SiteLanguage[] = SITE_LANGUAGES.map((language) => ({
  ...language,
  open: true,
  translatedPaths: ['/', '/tariffs', '/faq'],
}));

/** Только русский открыт: состояние до открытия других языков. */
const CLOSED: readonly SiteLanguage[] = SITE_LANGUAGES.map((language) => ({
  ...language,
  open: language.code === 'ru',
}));

describe('siteLanguages', () => {
  it('открыты все шесть языков сайта', () => {
    expect(openSiteLanguages().map((language) => language.code)).toEqual([
      'ru',
      'en',
      'de',
      'es',
      'pt-br',
      'fr',
    ]);
  });

  it('разбирает и собирает адреса с префиксом', () => {
    expect(splitSitePath('/de/tariffs/')).toEqual({ code: 'de', path: '/tariffs' });
    expect(splitSitePath('/pt-br')).toEqual({ code: 'pt-br', path: '/' });
    expect(splitSitePath('/tariffs')).toEqual({ code: 'ru', path: '/tariffs' });
    expect(splitSitePath('/design')).toEqual({ code: 'ru', path: '/design' });
    expect(splitSitePath('/ru/tariffs')).toEqual({ code: 'ru', path: '/ru/tariffs' });
    expect(localizedPath('/', 'fr')).toBe('/fr');
    expect(localizedPath('/legal/terms', 'es')).toBe('/es/legal/terms');
    expect(localizedPath('/tariffs', 'ru')).toBe('/tariffs');
  });

  it('ведёт на ту же страницу, а без перевода — на главную языка', () => {
    expect(switchTarget('/de/tariffs', 'fr', ALL)).toBe('/fr/tariffs');
    expect(switchTarget('/de/tariffs', 'ru', ALL)).toBe('/tariffs');
    expect(switchTarget('/vacancies/remote', 'de', ALL)).toBe('/de');
  });

  it('пункт языка самой страницы оставляет на ней, даже без пары', () => {
    expect(switchTarget('/salaries/product-manager', 'ru', ALL)).toBe('/salaries/product-manager');
    expect(switchTarget('/de/blog/ohne-paar', 'de', ALL)).toBe('/de/blog/ohne-paar');
  });

  it('даёт взаимные hreflang и x-default на английский', () => {
    expect(alternateLinks('/tariffs', ALL)).toEqual([
      { hreflang: 'ru', path: '/tariffs' },
      { hreflang: 'en', path: '/en/tariffs' },
      { hreflang: 'de', path: '/de/tariffs' },
      { hreflang: 'es', path: '/es/tariffs' },
      { hreflang: 'pt-BR', path: '/pt-br/tariffs' },
      { hreflang: 'fr', path: '/fr/tariffs' },
      { hreflang: 'x-default', path: '/en/tariffs' },
    ]);
  });

  it('не даёт hreflang, пока у страницы нет открытой пары', () => {
    expect(alternateLinks('/tariffs', CLOSED)).toEqual([]);
    expect(alternateLinks('/reports', ALL)).toEqual([]);
    expect(alternateLinks('/reports')).toEqual([]);
  });

  it('B918: hreflang каталога связывает только языковые корни, списки в поиск не идут', () => {
    expect(alternateLinks('/vacancies').map((link) => link.path)).toEqual([
      '/en/vacancies',
      '/de/vacancies',
      '/es/vacancies',
      '/pt-br/vacancies',
      '/fr/vacancies',
      '/en/vacancies',
    ]);
    expect(alternateLinks('/vacancies/remote')).toEqual([]);
    expect(localizedSitemapPaths()).toContain('/de/vacancies');
    expect(localizedSitemapPaths().filter((path) => /\/vacancies\//u.test(path))).toEqual([]);
    expect(switchTarget('/de/vacancies/remote', 'ru')).toBe('/vacancies/remote');
  });

  it('предлагает только открытый язык браузера, отличный от языка страницы', () => {
    expect(suggestedLanguage(['de-AT', 'en'], 'ru', ALL)?.code).toBe('de');
    expect(suggestedLanguage(['pt-PT'], 'ru', ALL)?.code).toBe('pt-br');
    expect(suggestedLanguage(['ru-RU', 'en'], 'ru', ALL)).toBeNull();
    expect(suggestedLanguage(['ja'], 'ru', ALL)).toBeNull();
    expect(suggestedLanguage(['en-US'], 'ru', CLOSED)).toBeNull();
    expect(suggestedLanguage(['en-US'], 'ru')?.code).toBe('en');
    expect(suggestedLanguage(['de-AT'], 'ru')?.code).toBe('de');
  });
});

describe('B874: адрес под /ru', () => {
  it('снимает все повторы префикса сразу, с любыми косыми чертами', () => {
    expect(russianAliasTarget('/ru//ru///ru/support?a=1')).toBe('/support?a=1');
    expect(russianAliasTarget('/ru\\ru/support')).toBe('/support');
    expect(russianAliasTarget('/ru//evil.example')).toBe('/evil.example');
    expect(russianAliasTarget('/ru/\t/evil.example')).toBeNull();
    expect(russianAliasTarget('/rubric')).toBeNull();
    expect(russianAliasTarget('/support')).toBeNull();
  });
});

describe('B874: «/» остаётся русской, если русский есть в языках браузера', () => {
  it.each([
    ['en-US,en;q=0.9,ru;q=0.8', null],
    ['en, ru', null],
    ['de,ru;q=0.3', null],
    ['en-US,en', '/en'],
    ['de', '/de'],
    ['zh', '/en'],
    ['de,*;q=0.5', '/de'],
    ['en,ru;q=0', '/en'],
  ])('%s', (header, expected) => {
    expect(homeRedirectPath(undefined, header)).toBe(expected);
  });

  it('выбор в шапке сильнее', () => {
    expect(homeRedirectPath('de', 'en,ru')).toBe('/de');
    expect(homeRedirectPath('en', 'ru')).toBe('/en');
  });
});
