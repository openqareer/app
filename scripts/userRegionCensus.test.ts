import { describe, expect, it } from 'vitest';
import { censusOf, maskedCensus, maskSmall } from './userRegionCensus';

describe('censusOf', () => {
  it('считает регионы, спорных и учётки без признаков', () => {
    const census = censusOf([
      {},
      { emailDomain: 'mail.ru' },
      { profileCountry: 'DE', emailDomain: 'web.de' },
      { emailDomain: 'web.de' },
    ]);
    expect(census).toEqual({ total: 4, ru: 3, eu: 1, contested: 0, withAnySignal: 3, noSignal: 1, withProfileCountry: 1 });
  });

  it('пустой вход — нули', () => {
    expect(censusOf([])).toMatchObject({ total: 0, ru: 0, eu: 0 });
  });
});

describe('маска малых групп', () => {
  it('1–4 учётки — «<5», ноль и от пяти — числом', () => {
    expect([0, 1, 4, 5, 120].map(maskSmall)).toEqual([0, '<5', '<5', 5, 120]);
  });

  it('в выводе перепись маскируется целиком', () => {
    const masked = maskedCensus(censusOf([{ profileCountry: 'DE', ipCountry: 'DE', language: 'en' }, ...Array.from({ length: 9 }, () => ({}))]));
    expect(masked).toMatchObject({ total: 10, ru: 9, eu: '<5', noSignal: 9 });
  });
});
