import type { DatabaseSync } from 'node:sqlite';
import { SALARY_COUNTRY_CITIES, type CountryCatalog } from '../../shared/salaryCountryCities';
import { FOREIGN_SALARY_CITIES, FOREIGN_SALARY_MARKETS } from '../../shared/foreignSalary';
import { parseSalaryLabel } from '../vacancies/catalogSalaryStats';
import { countryPoolPay } from './countryPoolPay';

/** Страны русских страниц и Германии с США: счёт раз в полчаса. */
export function countryCatalogCodes(): readonly string[] {
  return Object.keys(SALARY_COUNTRY_CITIES);
}

/** B921: GB, ES, FR — только для страниц на других языках, отдельный редкий расчёт. */
export function foreignCatalogCodes(): readonly string[] {
  return Object.keys(FOREIGN_SALARY_CITIES);
}

function citySlugs(code: string): readonly string[] {
  return Object.keys(SALARY_COUNTRY_CITIES[code] ?? {}).concat(FOREIGN_SALARY_CITIES[code] ?? []);
}

/**
 * B351 06b «Где искать» and SEO P2 pay: active catalog entries of the country's
 * known cities, counted over the (status, place_slug) index.
 */
export function countryCatalogFrom(database: DatabaseSync, code: string): CountryCatalog | null {
  const slugs = citySlugs(code);
  if (!slugs.length) return null;
  const rows = database
    .prepare(
      `SELECT place_slug AS slug, max(place_label) AS label, count(*) AS count
         FROM catalog_entries
        WHERE status = 'active' AND path <> '' AND place_slug IN (${slugs.map(() => '?').join(',')})
        GROUP BY place_slug`,
    )
    .all(...slugs) as { slug: string; label: string; count: number }[];
  const readAt = new Date().toISOString();
  const labels = database
    .prepare(
      `SELECT salary_label AS label, source_url AS source
         FROM catalog_entries
        WHERE status = 'active' AND path <> '' AND salary_label IS NOT NULL AND salary_label <> ''
          AND place_slug IN (${slugs.map(() => '?').join(',')})
        LIMIT 20000`,
    )
    .all(...slugs) as { label: string; source: string | null }[];
  const pay = countryPoolPay(
    labels.map((row) => row.label),
    readAt,
    labels.map((row) => boardHost(row.source)),
  );
  const localPay = localCurrencyPay(code, labels, readAt);
  const value: CountryCatalog = {
    cities: rows,
    readAt,
    ...(pay ? { pay } : {}),
    ...(localPay ? { localPay } : {}),
  };
  return value;
}

/** B921: цифра страницы на другом языке — только из вилок в местной валюте. */
function localCurrencyPay(
  code: string,
  rows: readonly { label: string; source: string | null }[],
  readAt: string,
) {
  const sign = FOREIGN_SALARY_MARKETS.find((market) => market.code === code)?.sign;
  if (!sign) return undefined;
  const local = rows.filter((row) => parseSalaryLabel(row.label)?.sign === sign);
  return countryPoolPay(
    local.map((row) => row.label),
    readAt,
    local.map((row) => boardHost(row.source)),
  );
}

/** The board a vacancy came from, by its host («boards.greenhouse.io» → «greenhouse.io»). */
export function boardHost(url: string | null): string {
  try {
    if (!url) return '';
    const labels = new URL(url).hostname.split('.');
    return labels.slice(-2).join('.');
  } catch {
    return '';
  }
}
