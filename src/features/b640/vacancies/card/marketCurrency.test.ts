import { formatMarketSalaryRange } from '../../../../../shared/marketSalaryEstimate';
import { describe, expect, it } from 'vitest';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { moneyLines } from './moneyLines';
import { moneyModel } from './desktop/moneyModel';

const rates = { date: '2026-12-01', rubPerUnit: { USD: 80 } };
const market = {
  low: 140_000,
  high: 230_000,
  currency: 'RUB',
  period: 'month',
  tax: 'unknown',
  computedAt: '2026-12-01T00:00:00Z',
} as const;
const item = {
  cluster: { id: 'v' },
  explanation: { marketSalary: market },
} as unknown as MatchedVacancyItem;

describe('B935: оценка рынка в карточке — в выбранной валюте', () => {
  it('широкая карточка: сумма, шкала и «сколько просить» в долларах', () => {
    const model = moneyModel({
      item,
      market,
      rates,
      currency: 'USD',
      expectation: { amount: 140_000, currency: 'RUB' },
    });
    const text = JSON.stringify(model);
    expect(model?.big).toContain('$');
    expect(model?.advice).toContain('$');
    expect(text).not.toContain('₽');
  });

  it('узкая карточка: сумма и подсказка в долларах', () => {
    const lines = moneyLines(item, rates, 'USD', { amount: 140_000, currency: 'RUB' });
    expect(lines?.big).toContain('$');
    expect(lines?.tip).not.toContain('₽');
  });

  it('рубли выбраны — как было', () => {
    expect(moneyLines(item, rates, 'RUB')?.big).toContain('₽');
  });
});

describe('оценка рынка с равными после округления концами', () => {
  it('показывает одно число', () => {
    expect(formatMarketSalaryRange({ low: 2960, high: 3040, currency: 'USD' })).toBe('≈ $3 тыс.');
  });
});

describe('широкая карточка: у вакансии своя зарплата', () => {
  const stated = {
    ...item,
    cluster: { id: 'v', salary: { from: 150_000, to: 200_000, currency: 'RUB', period: 'month' } },
  } as unknown as MatchedVacancyItem;

  it('рынок на шкале в рублях не пересчитывается туда и обратно', () => {
    const inRubles = moneyModel({ item: stated, market, rates, currency: 'RUB' });
    const inDollars = moneyModel({ item: stated, market, rates, currency: 'USD' });
    expect(inDollars?.scale).toEqual(inRubles?.scale);
  });

  it('без своей зарплаты шкала и совет остаются в выбранной валюте', () => {
    const model = moneyModel({ item, market, rates, currency: 'USD' });
    expect(model?.scale?.marketKey).toContain('$');
    expect(model?.advice).toContain('$');
  });
});
