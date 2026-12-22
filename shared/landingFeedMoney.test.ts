import { describe, expect, it } from 'vitest';
import { convertSalary, convertSalaryLabel } from './landingFeedMoney';
import { shortSalary } from './landingStats';

const rates = { date: '2026-12-22', rubPerUnit: { USD: 80, EUR: 100, CAD: 60, AED: 20 } };

describe('B926: feed salary in the visitor currency', () => {
  it('converts a stated range, marks it «≈» and keeps the period', () => {
    const label = convertSalaryLabel('100 000 — 120 000 $ в год', 'EUR', rates);
    expect(label.replace(/\s/gu, ' ')).toBe('≈ 80 000 — 96 000 € в год');
  });

  it('keeps the label of a salary already in that currency', () => {
    expect(convertSalaryLabel('от 4 500 € в месяц', 'EUR', rates)).toBe('от 4 500 € в месяц');
    expect(convertSalaryLabel('200 000 ₽ в месяц', 'RUB', rates)).toBe('200 000 ₽ в месяц');
  });

  it('shows the original without «≈» when there is no rate or the label is unreadable', () => {
    expect(convertSalaryLabel('30 000 PHP в месяц', 'USD', rates)).toBe('30 000 PHP в месяц');
    expect(convertSalaryLabel('100 000 $ в год', 'RUB', undefined)).toBe('100 000 $ в год');
    expect(convertSalaryLabel('по договорённости', 'USD', rates)).toBe('по договорённости');
  });

  it('reads decimals and three-letter currency codes', () => {
    expect(convertSalary('68 481,25 — 115 489,01 CAD в год', 'USD', rates)).toMatchObject({
      values: [51_000, 87_000],
      currency: 'USD',
      converted: true,
      period: 'в год',
    });
  });

  it('keeps the «≈» and the bound word through the short form', () => {
    expect(shortSalary('≈ 8 000 000 — 9 600 000 ₽ в год').amount.replace(/\s/gu, ' ')).toBe(
      '≈ 8–9,6 млн ₽',
    );
    expect(shortSalary('≈ от 8 000 $ в месяц').amount.startsWith('≈ от 8')).toBe(true);
  });
});
