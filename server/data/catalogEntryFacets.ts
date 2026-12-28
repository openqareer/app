/**
 * B889: поля строки каталога для фильтров «Формат работы» и «Зарплата от».
 *
 * Отдельная таблица по `cluster_id`, потому что `ALTER TABLE catalog_entries ADD COLUMN` на
 * большой STRICT-таблице проверяет все строки при запуске (B878). Формат и месячная зарплата в
 * рублях считаются один раз, при записи карточки и проходом обслуживания; запрос страницы
 * читает готовое. Строка уходит вместе с карточкой на всех путях удаления.
 *
 * Оценка размера на 2 млн строк: ключ-UUID 36 Б, формат 1 Б, две суммы до 8 Б и служебные поля
 * WITHOUT ROWID — около 60 Б на строку, 120–150 МБ вместе с деревом.
 */
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { convertAmount, type CurrencyRates } from '../../shared/currencyRates';
import { comparableMonthlyAmount } from '../../shared/monthlyRubSalary';
import { workFormatOf, type StatedWorkFormat, type StoredWorkFormat } from '../../shared/workFormat';
import { parseSalaryLabel } from '../vacancies/catalogSalaryStats';
import { labelPeriodOf } from '../vacancies/salaryLabel';

export const CATALOG_ENTRY_FACETS_TABLE = `
CREATE TABLE IF NOT EXISTS catalog_entry_facets (
  cluster_id TEXT PRIMARY KEY,
  work_format TEXT NOT NULL CHECK (work_format IN ('remote', 'hybrid', 'office', 'unknown')),
  salary_month_rub INTEGER,
  salary_mid_rub INTEGER
) STRICT, WITHOUT ROWID;
`;

const READY = new WeakSet<DatabaseSync>();

export function ensureCatalogEntryFacets(db: DatabaseSync): void {
  if (READY.has(db)) return;
  db.exec(CATALOG_ENTRY_FACETS_TABLE);
  READY.add(db);
}

/** Deletes the facets row of a card; every path that removes a catalog card calls it. */
export function forgetCatalogEntryFacets(db: DatabaseSync, clusterId: string): void {
  ensureCatalogEntryFacets(db);
  db.prepare('DELETE FROM catalog_entry_facets WHERE cluster_id = ?').run(clusterId);
}

const SIGN_CODE: Readonly<Record<string, string>> = {
  '': 'RUB',
  '₽': 'RUB',
  $: 'USD',
  '€': 'EUR',
  '£': 'GBP',
  '₸': 'KZT',
  '₴': 'UAH',
  Br: 'BYN',
};

/** Зарплата вакансии в рублях за месяц: верхняя граница и, у вилки «от — до», её середина. */
export interface MonthRub {
  readonly upper: number;
  readonly mid: number | null;
}

/**
 * Верхняя граница вилки в рублях за месяц; `null`, когда её не посчитать: нет зарплаты, нет курса
 * валюты или период неизвестен (почасовая ставка переводится по часам месяца).
 */
export function salaryMonthRub(
  label: string | null | undefined,
  rates: CurrencyRates | undefined,
): number | null {
  return monthRubOf(label, rates)?.upper ?? null;
}

export function monthRubOf(
  label: string | null | undefined,
  rates: CurrencyRates | undefined,
): MonthRub | null {
  if (!label) return null;
  const parsed = parseSalaryLabel(label);
  if (!parsed) return null;
  const code = SIGN_CODE[parsed.sign];
  if (!code) return null;
  const upper = parsed.to ?? parsed.from;
  if (upper === undefined) return null;
  // Подпись прежнего выпуска без периода читается по правилу периода; неизвестный период — без суммы.
  const period = parsed.period ?? labelPeriodOf({ from: parsed.from, to: parsed.to, currency: code });
  if (!period) return null;
  const toRub = (amount: number | undefined): number | null => {
    const monthly = comparableMonthlyAmount(amount, period);
    if (monthly === undefined) return null;
    const rub = convertAmount(monthly, code, 'RUB', rates);
    return rub === undefined || !Number.isFinite(rub) ? null : Math.round(rub);
  };
  const top = toRub(upper);
  if (top === null) return null;
  const low = parsed.from !== undefined && parsed.to !== undefined ? toRub(parsed.from) : null;
  return { upper: top, mid: low === null ? null : Math.round((low + top) / 2) };
}

export interface FacetSource {
  readonly isRemote: boolean;
  readonly statedWorkFormat?: StatedWorkFormat;
  readonly title: string;
  readonly summary?: string | null;
  readonly location?: string | null;
  readonly salaryLabel?: string | null;
}

export interface EntryFacets {
  readonly workFormat: StoredWorkFormat;
  readonly salaryMonthRub: number | null;
  /** Середина вилки «от — до» в рублях за месяц; без вилки `null`. */
  readonly salaryMidRub: number | null;
}

export function facetsOf(source: FacetSource, rates: CurrencyRates | undefined): EntryFacets {
  const rub = monthRubOf(source.salaryLabel, rates);
  return {
    workFormat: workFormatOf(source),
    salaryMonthRub: rub?.upper ?? null,
    salaryMidRub: rub?.mid ?? null,
  };
}

export function upsertCatalogEntryFacets(
  db: DatabaseSync,
  clusterId: string,
  facets: EntryFacets,
): void {
  ensureCatalogEntryFacets(db);
  db.prepare(
    `INSERT INTO catalog_entry_facets (cluster_id, work_format, salary_month_rub, salary_mid_rub)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(cluster_id) DO UPDATE SET work_format = excluded.work_format,
       salary_month_rub = excluded.salary_month_rub, salary_mid_rub = excluded.salary_mid_rub
      WHERE work_format IS NOT excluded.work_format
         OR salary_month_rub IS NOT excluded.salary_month_rub
         OR salary_mid_rub IS NOT excluded.salary_mid_rub`,
  ).run(
    clusterId,
    facets.workFormat,
    facets.salaryMonthRub as SQLInputValue,
    facets.salaryMidRub as SQLInputValue,
  );
}
