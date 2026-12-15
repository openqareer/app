import { describe, expect, it } from 'vitest';
import type { MatchedVacancyItem } from '../coach/cabinetTypes';
import type { CurrencyRates } from '../../../shared/currencyRates';
import { filterByScreenState } from './vacancyScreenCriteria';
import type { VacanciesScreenState } from './vacanciesScreenState';

function item(
  id: string,
  salary: { from?: number; to?: number; currency: string; period?: string },
) {
  return {
    cluster: { id, canonicalTitle: 'CTO', isRemote: false, salary, sources: [] },
    explanation: { clusterId: id },
  } as unknown as MatchedVacancyItem;
}

// Прод 23.11, «Карьера» ?role=CTO: Egen — в год, Arootah — в час (B765).
const items = [
  item('egen-year', { from: 218_000, to: 265_000, currency: 'USD', period: 'year' }),
  item('arootah-hour', { from: 250, to: 400, currency: 'USD', period: 'hour' }),
  item('moscow-month', { from: 600_000, to: 800_000, currency: 'RUR' }),
];
const rates: CurrencyRates = { date: '2026-11-23', rubPerUnit: { USD: 90 } };
const from = (salaryMinimum: number, includeMissingSalary = false): VacanciesScreenState => ({
  roles: [],
  regions: [],
  remoteOnly: false,
  salaryMinimum,
  salaryCurrency: 'RUR',
  includeMissingSalary,
});
const ids = (state: VacanciesScreenState) =>
  filterByScreenState(items, state, '2026-11-23', rates).map((entry) => entry.cluster.id);

describe('«Деньги от» сравнивает сумму в месяц (B765)', () => {
  it('годовая вилка делится на 12: 265 тыс. USD в год — ≈ 1 988 тыс. ₽ в месяц', () => {
    expect(ids(from(1_900_000))).toEqual(['egen-year', 'arootah-hour']);
    expect(ids(from(2_500_000))).toEqual(['arootah-hour']);
    expect(ids(from(7_000_000))).toEqual([]);
  });

  it('почасовая ставка сравнивается по полной занятости (B866)', () => {
    // 400 USD в час × 2080 / 12 = 69 333 USD в месяц ≈ 6,24 млн ₽; 250 USD в час — ниже порога 4 млн не уходит.
    expect(ids(from(30_000))).toEqual(['egen-year', 'arootah-hour', 'moscow-month']);
    expect(ids(from(6_000_000))).toEqual(['arootah-hour']);
  });

  it('«не указана» добавляет только строки без суммы в месяц: почасовая сравнена сама (B866)', () => {
    expect(ids(from(7_000_000, true))).toEqual([]);
  });
});

describe('«Деньги от» не берёт сумму без периода 100–999 (B765, решение 23.11)', () => {
  it('per diem 450–600 USD не проходит ни «от 30 тыс.», ни «от 1 тыс.»', () => {
    const perDiem = [item('per-diem', { from: 450, to: 600, currency: 'USD' })];
    const pick = (salaryMinimum: number) =>
      filterByScreenState(perDiem, from(salaryMinimum), '2026-11-23', rates).map(
        (e) => e.cluster.id,
      );
    expect(pick(30_000)).toEqual([]);
    expect(pick(1_000)).toEqual([]);
  });
});
