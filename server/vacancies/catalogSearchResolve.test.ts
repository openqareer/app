import { describe, expect, it } from 'vitest';
import {
  languageSearchCatalog,
  resolveSearch,
  russianSearchCatalog,
  type SearchAsked,
} from './catalogSearchResolve';
import type { CatalogListingSummary } from './vacancyCatalogFacets';
import { buildSearchIndex } from './vacancyCatalogSearch';

const PLACES: Readonly<Record<string, string>> = {
  moscow: 'Москва',
  'saint-petersburg': 'Санкт-Петербург',
  columbus: 'Columbus',
  houston: 'Хьюстон',
  remote: 'Удалённо',
  paris: 'Paris',
  montreal: 'Montréal',
  berlin: 'Berlin',
  vienna: 'Wien',
};

const summary = (
  place: string,
  count: number,
  role?: readonly [string, string],
): CatalogListingSummary => ({
  place,
  placeLabel: PLACES[place]!,
  path: `/vacancies/${place}${role ? `/${role[0]}` : ''}`,
  count,
  ...(role ? { role: role[0], roleLabel: role[1] } : {}),
});

const DRIVER = ['driver', 'Водитель'] as const;
const BACKEND = ['backend-developer', 'Бэкенд-разработчик'] as const;
const COOK = ['cook', 'Повар'] as const;
const PROGRAMS = ['program-manager', 'Менеджер программ'] as const;
const PRODUCTS = ['product-manager', 'Менеджер продукта'] as const;
const SUPPORT = ['support', 'Специалист поддержки'] as const;

const RUSSIAN = [
  ...Object.keys(PLACES).map((place) => summary(place, 1000)),
  summary('columbus', 100, DRIVER),
  summary('moscow', 5, DRIVER),
  summary('saint-petersburg', 3, DRIVER),
  summary('moscow', 10, BACKEND),
  summary('columbus', 50, BACKEND),
  summary('houston', 40, COOK),
  summary('moscow', 9, PROGRAMS),
  summary('moscow', 8, PRODUCTS),
  summary('moscow', 2, SUPPORT),
  summary('remote', 30, SUPPORT),
];

const asked = (fields: Partial<SearchAsked>): SearchAsked => ({ role: '', city: '', ...fields });

const russian = (fields: Partial<SearchAsked>, extra: readonly string[] = []) =>
  resolveSearch(
    asked(fields),
    russianSearchCatalog(RUSSIAN, buildSearchIndex(RUSSIAN), (place, role) =>
      extra.includes(`${place}/${role}`),
    ),
  );

describe('куда ведёт «Найти»: русский каталог', () => {
  it('одна подходящая профессия без города: список города России, не чужой самый большой', () => {
    expect(russian({ role: 'водител' })).toEqual({ place: 'moscow', role: 'driver' });
    expect(russian({ role: 'бэкенд' })).toEqual({ place: 'moscow', role: 'backend-developer' });
  });

  it('удалённый список считается своим, берётся больший', () => {
    expect(russian({ role: 'поддержки' })).toEqual({ place: 'remote', role: 'support' });
  });

  it('списка нет ни в России, ни удалённо: поиск названия по всем городам', () => {
    expect(russian({ role: 'повар' })).toEqual({ title: 'повар' });
  });

  it('профессия из подсказки без города ведёт себя так же', () => {
    expect(russian({ role: 'Водитель', roleSlug: 'driver' })).toEqual({
      place: 'moscow',
      role: 'driver',
    });
    expect(russian({ role: 'Повар', roleSlug: 'cook' })).toEqual({ title: 'Повар' });
  });

  it('выбранный город сохраняется, даже чужой', () => {
    expect(russian({ role: 'водител', city: 'Columbus' })).toEqual({
      place: 'columbus',
      role: 'driver',
    });
    expect(russian({ role: 'бэкенд', city: 'saint petersburg' })).toEqual({
      place: 'saint-petersburg',
      title: 'бэкенд',
    });
    expect(russian({ role: 'x', city: 'x', citySlug: 'moscow', roleSlug: 'driver' })).toEqual({
      place: 'moscow',
      role: 'driver',
    });
  });

  it('короткий список, которого нет среди опубликованных, тоже открывается', () => {
    expect(russian({ role: 'повар', city: 'Москва' }, ['moscow/cook'])).toEqual({
      place: 'moscow',
      role: 'cook',
    });
  });

  it('подходят несколько или ни одна: поиск названия, город сохранён', () => {
    expect(russian({ role: 'менеджер прод', city: 'Москва' })).toEqual({
      place: 'moscow',
      role: 'product-manager',
    });
    expect(russian({ role: 'менеджер', city: 'Москва' })).toEqual({
      place: 'moscow',
      title: 'менеджер',
    });
    expect(russian({ role: 'стеклодув' })).toEqual({ title: 'стеклодув' });
    expect(russian({ role: 'во' })).toEqual({ title: 'во' });
  });

  it('латиница из адреса находит профессию', () => {
    expect(russian({ role: 'product man', city: 'moscow' })).toEqual({
      place: 'moscow',
      role: 'product-manager',
    });
  });

  it('неизвестный город не отбрасывается', () => {
    expect(russian({ role: 'водител', city: 'Москваа' })).toEqual({ ask: 'city' });
  });

  it('тот же текст на странице поиска по названию ищется снова', () => {
    expect(russian({ role: 'водител', city: 'Москва', keepTitle: true })).toEqual({
      place: 'moscow',
      title: 'водител',
    });
  });

  it('без профессии: город или весь каталог; незнакомые слаги не принимаются', () => {
    expect(russian({ city: 'Москва' })).toEqual({ place: 'moscow' });
    expect(russian({})).toEqual({});
    expect(russian({ role: 'повар', roleSlug: '../x', citySlug: '//evil' })).toEqual({
      title: 'повар',
    });
  });
});

const NURSE = ['krankenpfleger', 'Krankenpfleger'] as const;
const ACCOUNTANT = ['comptable', 'Comptable'] as const;

const language = (code: 'de' | 'fr', listings: readonly CatalogListingSummary[], role: string) =>
  resolveSearch(
    asked({ role }),
    languageSearchCatalog(code, listings, buildSearchIndex(listings, code)),
  );

describe('куда ведёт «Найти»: каталог на другом языке', () => {
  const cities = ['paris', 'montreal', 'berlin', 'vienna', 'remote'].map((p) => summary(p, 500));

  it('без города: город страны языка, а не самый большой', () => {
    const listings = [
      ...cities,
      summary('montreal', 100, ACCOUNTANT),
      summary('paris', 20, ACCOUNTANT),
      summary('vienna', 100, NURSE),
      summary('berlin', 10, NURSE),
    ];
    expect(language('fr', listings, 'comptab')).toEqual({ place: 'paris', role: 'comptable' });
    expect(language('de', listings, 'Krankenpfleger')).toEqual({
      place: 'berlin',
      role: 'krankenpfleger',
    });
  });

  it('в стране списка нет: удалённый, иначе поиск по всем городам', () => {
    const abroad = [...cities, summary('montreal', 100, ACCOUNTANT)];
    expect(language('fr', abroad, 'comptable')).toEqual({ title: 'comptable' });
    expect(language('fr', [...abroad, summary('remote', 4, ACCOUNTANT)], 'comptable')).toEqual({
      place: 'remote',
      role: 'comptable',
    });
  });
});
