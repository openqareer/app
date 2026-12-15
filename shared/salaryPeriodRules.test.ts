import { describe, expect, it } from 'vitest';
import type { CurrencyRates } from './currencyRates';
import {
  HOURS_PER_MONTH,
  comparableMonthlyAmount,
  comparableMonthlySalary,
  monthlyRubSalary,
  salaryPeriodOf,
  shownSalaryPeriod,
} from './monthlyRubSalary';
import { meetsMonthlySalaryMinimum } from './monthlySalaryMinimum';

const rates: CurrencyRates = { date: '2026-12-16', rubPerUnit: { USD: 90, EUR: 100 } };

describe('B866: период зарплаты — час, месяц, год, неизвестно', () => {
  it('сильная валюта меньше 100 без периода — ставка в час (решение 2)', () => {
    expect(salaryPeriodOf({ from: 15, currency: 'USD' }, rates)).toBe('hour');
    expect(salaryPeriodOf({ from: 15, to: 25, currency: 'EUR' }, undefined)).toBe('hour');
    expect(shownSalaryPeriod({ from: 15, currency: 'GBP' }, undefined)).toBe('hour');
    // слабая валюта и рубли без периода — месяц, как прежде
    expect(salaryPeriodOf({ from: 15, currency: 'RUR' }, rates)).toBe('month');
    expect(salaryPeriodOf({ from: 50, currency: 'PLN' }, rates)).toBe('month');
  });

  it('названный источником период главнее порогов; «unknown» остаётся неизвестным', () => {
    expect(salaryPeriodOf({ from: 15, currency: 'USD', period: 'month' }, rates)).toBe('month');
    expect(salaryPeriodOf({ from: 5, currency: 'USD', period: 'unknown' }, rates)).toBe('unknown');
    expect(salaryPeriodOf({ from: 500_000, currency: 'RUR', period: 'unknown' }, rates)).toBe(
      'unknown',
    );
  });

  it('час в месяц: 2080 часов в год, делить на 12 — одна константа', () => {
    expect(HOURS_PER_MONTH).toBeCloseTo(2080 / 12, 10);
    expect(comparableMonthlyAmount(15, 'hour')).toBeCloseTo(2600, 6);
    expect(comparableMonthlyAmount(120_000, 'year')).toBe(10_000);
    expect(comparableMonthlyAmount(100_000, 'month')).toBe(100_000);
    expect(comparableMonthlyAmount(15, 'unknown')).toBeUndefined();
  });

  it('вилка для сортировки: час переведён в месяц, неизвестный период без суммы', () => {
    const hourly = comparableMonthlySalary(
      { from: 15, to: 25, currency: 'USD', period: 'hour' },
      rates,
    );
    expect(hourly?.from).toBeCloseTo(2600, 6);
    expect(hourly?.period).toBe('month');
    expect(
      comparableMonthlySalary({ from: 5, currency: 'USD', period: 'unknown' }, rates),
    ).toBeUndefined();
  });

  it('рыночные оценки и вилки ролей ставки в час по-прежнему не берут', () => {
    expect(monthlyRubSalary({ from: 15, currency: 'USD' }, rates)).toBeUndefined();
    expect(
      monthlyRubSalary({ from: 15, to: 30, currency: 'USD', period: 'hour' }, rates),
    ).toBeUndefined();
    expect(
      monthlyRubSalary({ from: 5, currency: 'USD', period: 'unknown' }, rates),
    ).toBeUndefined();
  });
});

describe('B866: фильтр «Зарплата от» сравнивает ставку в час по полной занятости', () => {
  it('15 $/час = 2 600 $/мес = 234 000 ₽: проходит порог 200 000, не проходит 300 000', () => {
    const hourly = { from: 15, currency: 'USD', period: 'hour' };
    expect(meetsMonthlySalaryMinimum(hourly, 200_000, 'RUB', rates)).toBe(true);
    expect(meetsMonthlySalaryMinimum(hourly, 300_000, 'RUB', rates)).toBe(false);
  });

  it('15 $ без периода — тоже час, а не 15 долларов в месяц', () => {
    expect(meetsMonthlySalaryMinimum({ from: 15, currency: 'USD' }, 200_000, 'RUB', rates)).toBe(
      true,
    );
  });

  it('год делится на 12; неизвестный период остаётся в списке без сравнения', () => {
    const yearly = { from: 157_500, to: 283_500, currency: 'USD', period: 'year' };
    expect(meetsMonthlySalaryMinimum(yearly, 2_000_000, 'RUB', rates)).toBe(true);
    expect(meetsMonthlySalaryMinimum(yearly, 3_000_000, 'RUB', rates)).toBe(false);
    const unknown = { from: 450, currency: 'USD' };
    expect(meetsMonthlySalaryMinimum(unknown, 9_000_000, 'RUB', rates)).toBe(true);
  });
});
