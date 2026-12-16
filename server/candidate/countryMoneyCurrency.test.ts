import { describe, expect, it } from 'vitest';
import {
  currencyForCountry,
  effectiveMoneyCurrency,
  namedSearchCurrency,
} from './countryMoneyCurrency';

describe('B880: валюта по стране', () => {
  it.each([
    ['RU', 'RUB'],
    ['US', 'USD'],
    ['DE', 'EUR'],
    ['BG', 'EUR'],
    ['AE', 'AED'],
    ['KZ', 'USD'],
    ['GB', 'USD'],
  ])('%s → %s', (country, currency) => {
    expect(currencyForCountry(country)).toBe(currency);
  });

  it.each([[null], ['ZZ'], ['']])('страна неизвестна (%s) — значения нет', (country) => {
    expect(currencyForCountry(country)).toBeNull();
  });
});

describe('B880: валюта, названная в условиях поиска', () => {
  it('берёт валюту суммы, которую человек указал', () => {
    expect(namedSearchCurrency({ salaryFloor: 200_000, salaryCurrency: 'RUB' })).toBe('RUB');
    expect(namedSearchCurrency({ salaryFloor: 5_000, salaryCurrency: 'eur' })).toBe('EUR');
    expect(namedSearchCurrency({ salaryFloor: 200_000 })).toBe('RUB');
  });

  it('не-рублёвая валюта без суммы тоже выбрана человеком', () => {
    expect(namedSearchCurrency({ salaryCurrency: 'AED' })).toBe('AED');
  });

  it('рубль без суммы подставлен формой сам и названным не считается', () => {
    expect(namedSearchCurrency({ salaryCurrency: 'RUB' })).toBeNull();
    expect(namedSearchCurrency({ salaryFloor: 0, salaryCurrency: 'RUB' })).toBeNull();
    expect(namedSearchCurrency(null)).toBeNull();
  });

  it('валюту, которой экран не показывает, пропускает', () => {
    expect(namedSearchCurrency({ salaryFloor: 1_000, salaryCurrency: 'KZT' })).toBeNull();
  });
});

describe('B880: порядок', () => {
  it('выбор → названное → страна', () => {
    expect(effectiveMoneyCurrency('RUB', 'EUR', 'USD')).toBe('RUB');
    expect(effectiveMoneyCurrency(null, 'EUR', 'USD')).toBe('EUR');
    expect(effectiveMoneyCurrency(null, null, 'USD')).toBe('USD');
  });

  it('без значения по стране (старый аккаунт) условия поиска не подставляются', () => {
    expect(effectiveMoneyCurrency(null, 'EUR', null)).toBeNull();
    expect(effectiveMoneyCurrency('AED', 'EUR', null)).toBe('AED');
  });
});
