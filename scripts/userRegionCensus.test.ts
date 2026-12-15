import { describe, expect, it } from 'vitest';
import { censusOf } from './userRegionCensus';

describe('censusOf', () => {
  it('считает регионы, спорных и учётки без признаков', () => {
    const census = censusOf([
      {},
      { emailDomain: 'mail.ru' },
      { profileCountry: 'DE', emailDomain: 'web.de' },
      { emailDomain: 'web.de' },
    ]);
    expect(census).toEqual({ total: 4, ru: 3, eu: 1, contested: 0, withAnySignal: 3, withProfileCountry: 1 });
  });

  it('пустой вход — нули', () => {
    expect(censusOf([])).toMatchObject({ total: 0, ru: 0, eu: 0 });
  });
});
