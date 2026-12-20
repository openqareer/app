import { afterEach, describe, expect, it } from 'vitest';
import { createTranslator, setTranslatorSource } from '../../../shared/i18n/t';
import { foreignPriceLabel, priceLabel } from './priceLabel';

describe('B845: цена на языке кабинета', () => {
  afterEach(() => setTranslatorSource(null));

  it('по-русски пишется как на сайте', () => {
    expect(priceLabel(240_000, 'RUB')).toBe('2 400 ₽');
    expect(priceLabel(3_900, 'USD')).toBe('$39');
  });

  it('по-английски знак валюты стоит перед суммой', () => {
    const english = createTranslator('en');
    setTranslatorSource(() => english);
    expect(priceLabel(240_000, 'RUB')).toBe('₽2,400');
    expect(priceLabel(3_950, 'USD')).toBe('$39.50');
  });

  it('рублёвый счёт иностранной цены не имеет', () => {
    expect(foreignPriceLabel({ amountKopecks: 240_000 })).toBeNull();
    expect(
      foreignPriceLabel({ amountKopecks: 240_000, priceCurrency: 'USD', priceMinor: 3_900 }),
    ).toBe('$39');
  });
});
