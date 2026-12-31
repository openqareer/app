import { describe, expect, it } from 'vitest';
import { RUSSIAN_CITY_DISTRICT } from './locationGazetteer';
import { russianCityName } from './salaryCountryCities';

describe('russianCityName', () => {
  it('writes every Russian city of the gazetteer as a proper name', () => {
    const lowercase = Object.keys(RUSSIAN_CITY_DISTRICT).filter(
      (key) => !/^[А-ЯЁ]/u.test(russianCityName('', key)),
    );
    expect(lowercase).toEqual([]);
  });

  it('keeps the inner spelling of compound names', () => {
    expect(russianCityName('', 'ростов-на-дону')).toBe('Ростов-на-Дону');
    expect(russianCityName('', 'нижний новгород')).toBe('Нижний Новгород');
    expect(russianCityName('', 'набережные челны')).toBe('Набережные Челны');
  });

  it('leaves an unknown label as it is', () => {
    expect(russianCityName('some-town', 'Some Town')).toBe('Some Town');
  });
});
