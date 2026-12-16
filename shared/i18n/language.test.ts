import { describe, expect, it } from 'vitest';
import { acceptedInterfaceLanguage, chooseInterfaceLanguage } from './language';

describe('B845: язык интерфейса', () => {
  it.each([
    ['ru-RU,ru;q=0.9,en;q=0.8', 'ru'],
    ['en-US,en;q=0.9,ru;q=0.8', 'en'],
    ['ru;q=0.4, en;q=0.9', 'en'],
    ['de-DE,de;q=0.9,ru;q=0.5', 'ru'],
    ['en;q=0,ru', 'ru'],
    ['de-DE', null],
    ['*', null],
    ['', null],
    [undefined, null],
  ])('Accept-Language %s → %s', (header, expected) => {
    expect(acceptedInterfaceLanguage(header)).toBe(expected);
  });

  it('выбор человека сильнее браузера и страны', () => {
    expect(chooseInterfaceLanguage({ chosen: 'ru', acceptLanguage: 'en', country: 'US' })).toBe(
      'ru',
    );
    expect(chooseInterfaceLanguage({ chosen: 'fr', acceptLanguage: 'en' })).toBe('en');
  });

  it('страна не перебивает язык браузера', () => {
    expect(chooseInterfaceLanguage({ acceptLanguage: 'ru', country: 'DE' })).toBe('ru');
    expect(chooseInterfaceLanguage({ acceptLanguage: 'en', country: 'RU' })).toBe('en');
  });

  it('страна решает только при неподдерживаемом языке; без признаков — русский', () => {
    expect(chooseInterfaceLanguage({ acceptLanguage: 'kk', country: 'by' })).toBe('ru');
    expect(chooseInterfaceLanguage({ acceptLanguage: 'de', country: 'DE' })).toBe('en');
    expect(chooseInterfaceLanguage({ acceptLanguage: 'de' })).toBe('ru');
    expect(chooseInterfaceLanguage({})).toBe('ru');
  });
});
