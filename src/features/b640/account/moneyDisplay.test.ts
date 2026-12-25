import { describe, expect, it, vi } from 'vitest';
import { convertMarketSalary } from '../../../../shared/marketSalaryEstimate';
import { currencyUnit } from './moneyDisplay';

const rates = { date: '2026-12-01', rubPerUnit: { USD: 80, EUR: 100 } };

describe('B935: оценка рынка в выбранной валюте', () => {
  const market = { low: 140_000, high: 230_000, currency: 'RUB' };

  it('пересчитывает рублёвую оценку в доллары, до сотен', () => {
    expect(convertMarketSalary(market, 'USD', rates)).toEqual({
      low: 1_800,
      high: 2_900,
      currency: 'USD',
    });
  });

  it('без курса, при ORIG и той же валюте оставляет как было', () => {
    expect(convertMarketSalary(market, 'USD', undefined)).toBe(market);
    expect(convertMarketSalary(market, 'ORIG', rates)).toBe(market);
    expect(convertMarketSalary(market, 'RUB', rates)).toBe(market);
  });
});

describe('B935: обозначение валюты у поля ввода', () => {
  it('вне русского интерфейса рубли пишутся кодом, а не знаком', () => {
    vi.doMock('../../../../shared/i18n/dates', () => ({ isRussianInterface: () => false }));
    expect(currencyUnit('USD')).toBe('$');
    expect(currencyUnit('EUR')).toBe('€');
    expect(currencyUnit('AED')).toBe('AED');
  });
});
