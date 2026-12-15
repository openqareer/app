import { describe, expect, it } from 'vitest';
import { salaryMoneyView } from './format';

const rates = { date: '2026-12-16', rubPerUnit: { USD: 90, EUR: 100 } };
const unknownPeriod = { from: 450, to: 450, currency: 'USD', period: 'unknown' } as never;
const orig = { currency: 'ORIG', rates } as const;

describe('B866: кабинет подписывает период по тому же правилу, что и публичные страницы', () => {
  it('15 $ без периода — «в час», явная ставка — «в час», год — «в год»', () => {
    expect(salaryMoneyView({ from: 15, to: 15, currency: 'USD' }, orig).text).toBe('$15 в час');
    expect(salaryMoneyView({ from: 15, currency: 'USD', period: 'hour' }, orig).text).toContain(
      'в час',
    );
    expect(salaryMoneyView({ from: 157_500, to: 283_500, currency: 'USD' }, orig).text).toContain(
      'в год',
    );
  });

  it('месячные суммы без слова (утверждённый макет); неизвестный период не подписан', () => {
    const month = salaryMoneyView({ from: 300_000, currency: 'RUR' }, orig).text;
    expect(month).not.toMatch(/в (?:месяц|час|год)/u);
    const unknown = salaryMoneyView(unknownPeriod, orig).text;
    expect(unknown).not.toMatch(/в (?:месяц|час|год)/u);
  });
});
