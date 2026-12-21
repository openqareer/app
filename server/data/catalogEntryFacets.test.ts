import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import type { CurrencyRates } from '../../shared/currencyRates';
import {
  facetsOf,
  forgetCatalogEntryFacets,
  salaryMonthRub,
  upsertCatalogEntryFacets,
} from './catalogEntryFacets';

const rates: CurrencyRates = { date: '2026-12-18', rubPerUnit: { USD: 80, EUR: 90 } };

describe('месячная зарплата в рублях (B889)', () => {
  it('рубли: период берётся из подписи, верхняя граница вилки', () => {
    expect(salaryMonthRub('150 000 — 200 000 ₽ в месяц', rates)).toBe(200_000);
    expect(salaryMonthRub('от 120 000 ₽ в месяц', rates)).toBe(120_000);
    expect(salaryMonthRub('1 200 000 ₽ в год', rates)).toBe(100_000);
  });

  it('валюта переводится по курсу, год делится на 12, час умножается', () => {
    expect(salaryMonthRub('6 000 $ в месяц', rates)).toBe(480_000);
    expect(salaryMonthRub('120 000 $ в год', rates)).toBe(800_000);
    expect(salaryMonthRub('50 $ в час', rates)).toBeGreaterThan(0);
  });

  it('без курса, без периода и без зарплаты суммы нет', () => {
    expect(salaryMonthRub('6 000 $ в месяц', undefined)).toBeNull();
    expect(salaryMonthRub('6 000 $ в месяц', { date: '2026-12-18', rubPerUnit: {} })).toBeNull();
    expect(salaryMonthRub(null, rates)).toBeNull();
    expect(salaryMonthRub('по договорённости', rates)).toBeNull();
  });

  it('подпись прежнего выпуска без периода читается по правилу периода', () => {
    expect(salaryMonthRub('120 000 ₽', rates)).toBe(120_000);
  });
});

describe('таблица фасетов (B889)', () => {
  it('строка пишется, не переписывается без изменений и уходит с карточкой', () => {
    const db = new DatabaseSync(':memory:');
    const facets = facetsOf(
      { isRemote: true, title: 'Dev', salaryLabel: '100 000 ₽ в месяц' },
      rates,
    );
    upsertCatalogEntryFacets(db, 'a', facets);
    upsertCatalogEntryFacets(db, 'a', facets);
    expect(db.prepare('SELECT * FROM catalog_entry_facets').all()).toEqual([
      { cluster_id: 'a', work_format: 'remote', salary_month_rub: 100_000, salary_mid_rub: null },
    ]);
    forgetCatalogEntryFacets(db, 'a');
    expect(db.prepare('SELECT count(*) AS n FROM catalog_entry_facets').get()).toEqual({ n: 0 });
  });
});
