import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancySalary } from '../domain/unifiedVacancy';
import { hasOtherSalary, statedSalaryOf } from './statedSalary';

const year = (from?: number, to?: number, currency = 'USD'): VacancySalary => ({
  ...(from ? { from } : {}),
  ...(to ? { to } : {}),
  currency,
  period: 'year',
});
const month = (from?: number, to?: number): VacancySalary => ({
  ...year(from, to, 'RUR'),
  period: 'month',
});
const fromText = (text: string, salary?: VacancySalary) =>
  statedSalaryOf({ title: 'Mechanic', description: text, salary } as UnifiedVacancy);

describe('разные зарплаты работодателя', () => {
  it.each([
    [year(50_000, 60_000), year(70_000, 80_000)],
    [month(100_000, 132_000), month(73_500, 95_500)],
    [{ from: 58_000, to: 65_000, currency: 'USD' }, year(70_000, 80_000)],
    [month(100_000, 132_000), { ...month(73_500, 95_500), currency: 'RUB' }],
  ])('%j и %j — разные', (a, b) => {
    expect(hasOtherSalary(a, b)).toBe(true);
    expect(hasOtherSalary(b, a)).toBe(true);
  });

  it.each([
    ['вилки касаются', year(50_000, 60_000), year(60_000, 80_000)],
    ['«от» открыто сверху', month(70_000), month(120_000)],
    ['названа одна', year(50_000, 60_000), undefined],
    ['разный период', year(50_000, 60_000), { ...year(20, 30), period: 'hour' as const }],
    ['разная валюта', year(50_000, 60_000), year(70_000, 80_000, 'EUR')],
    [
      'период неизвестен',
      { from: 200, to: 250, currency: 'USD' },
      { from: 300, to: 350, currency: 'USD' },
    ],
  ])('%s — решает текст', (_name, a, b) => {
    expect(hasOtherSalary(a, b)).toBe(false);
    expect(hasOtherSalary(b, a)).toBe(false);
  });
});

describe('зарплата, названная в тексте', () => {
  it.each([
    ['The expected hiring range for this position is $35.79-$35.99.', 35.79, 35.99],
    ['We offer $19.00 - $22.00 per hour', 19, 22],
    ['Base salary range: $120,000 - $150,000', 120_000, 150_000],
  ])('%s', (text, from, to) => {
    expect(fromText(text)).toMatchObject({ from, to, currency: 'USD' });
  });

  it.each([
    'Pay range $20 - $22 in Ohio, pay range $25 - $27 in New York',
    'Gift cards of $10 - $20 for every referral',
    'Pay for projects of $10 - $20M',
  ])('%s — не читается', (text) => {
    expect(fromText(text)).toBeUndefined();
  });

  it('поле источника важнее текста', () => {
    expect(fromText('Pay range: $19.00 - $22.00', year(50_000, 60_000))).toMatchObject({
      from: 50_000,
    });
  });
});
