import { describe, expect, it } from 'vitest';
import {
  acceptedInterfaceLanguage,
  CABINET_LANGUAGES,
  chooseInterfaceLanguage,
  INTERFACE_LANGUAGES,
  type LanguageEvidence,
} from './language';

const choose = (evidence: LanguageEvidence) => chooseInterfaceLanguage(evidence, CABINET_LANGUAGES);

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
    expect(acceptedInterfaceLanguage(header, CABINET_LANGUAGES)).toBe(expected);
  });

  it.each([
    ['pt-BR,pt;q=0.9,en;q=0.8', 'pt-BR'],
    ['pt-PT,en;q=0.8', 'pt-BR'],
    ['pt', 'pt-BR'],
    ['de-AT,de;q=0.9', 'de'],
    ['es-419,es;q=0.9', 'es'],
    ['fr-CA', 'fr'],
    ['ptx,en;q=0.5', 'en'],
  ])('все шесть языков: %s → %s', (header, expected) => {
    expect(acceptedInterfaceLanguage(header, INTERFACE_LANGUAGES)).toBe(expected);
  });

  it('язык, которого здесь ещё нет, не выбирается, даже если его выбрали на сайте', () => {
    const evidence = { chosen: 'pt-BR', acceptLanguage: 'en' };
    expect(choose(evidence)).toBe('en');
    expect(chooseInterfaceLanguage(evidence, INTERFACE_LANGUAGES)).toBe('pt-BR');
  });

  it('выбор человека сильнее браузера и страны', () => {
    expect(choose({ chosen: 'ru', acceptLanguage: 'en', country: 'US' })).toBe('ru');
    expect(choose({ chosen: 'fr', acceptLanguage: 'en' })).toBe('en');
  });

  it('страна не перебивает язык браузера', () => {
    expect(choose({ acceptLanguage: 'ru', country: 'DE' })).toBe('ru');
    expect(choose({ acceptLanguage: 'en', country: 'RU' })).toBe('en');
  });

  it('страна решает только при неподдерживаемом языке; без признаков — русский', () => {
    expect(choose({ acceptLanguage: 'kk', country: 'by' })).toBe('ru');
    expect(choose({ acceptLanguage: 'de', country: 'DE' })).toBe('en');
    expect(choose({ acceptLanguage: 'de' })).toBe('ru');
    expect(choose({})).toBe('ru');
  });
});
