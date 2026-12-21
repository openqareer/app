import { afterEach, describe, expect, it } from 'vitest';
import { messages } from '../../../shared/i18n/catalogs/en';
import { createTranslator, setTranslatorSource } from '../../../shared/i18n/t';
import { CITY_COUNTRY, CITY_NAMES } from '../../../shared/locationGazetteer';
import { RELOCATION_CITIES } from '../relocation/relocationScenarioFamily';
import { placeLabel } from './placeLabel';

const speak = (language: 'ru' | 'en') => {
  const translator = language === 'en' ? createTranslator('en', messages) : createTranslator('ru');
  setTranslatorSource(() => translator);
};

describe('B845: места на языке кабинета', () => {
  afterEach(() => speak('ru'));

  it('у каждого города справочника и «Релокации» есть название латиницей', () => {
    speak('en');
    const cities = [
      ...Object.values(CITY_NAMES),
      ...Object.keys(CITY_COUNTRY),
      ...Object.values(RELOCATION_CITIES).flat(),
    ];
    expect([...new Set(cities)].filter((city) => /[а-яё]/iu.test(placeLabel(city)))).toEqual([]);
    expect(placeLabel('Лимасол, Кипр')).toBe('Limassol, Cyprus');
    expect(placeLabel('Черногория')).toBe('Montenegro');
  });

  it('по-русски место не меняется', () => {
    expect(placeLabel('Лимасол, Кипр')).toBe('Лимасол, Кипр');
  });
});
