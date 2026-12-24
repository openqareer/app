/**
 * B702 (прод 24.12): `/salaries/usa` четыре раза за сутки останавливала сайт на 8–15 с. Счёт
 * вакансий по городам страны шёл в главном потоке на каждом истечении 15-минутной памяти. Теперь
 * его делает поток обновления раз в полчаса, а страница берёт готовое, пусть и прежнее.
 */
import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { SALARY_COUNTRY_CITIES, type CountryCatalog } from '../../shared/salaryCountryCities';
import { countryCatalogFrom } from './countryCatalog';

/** Страница прочитала сама: поток ещё не отдал первую выборку. */
const DIRECT_READ_TTL_MS = 15 * 60_000;

const cache = new Map<string, { readonly value: CountryCatalog; readonly until: number }>();

/** Из потока: действует, пока не придёт следующая выборка. */
export function setCountryCatalog(code: string, value: CountryCatalog): void {
  cache.set(code, { value, until: Infinity });
}

export function loadCountryCatalog(databasePath: string, code: string): CountryCatalog | null {
  if (!Object.keys(SALARY_COUNTRY_CITIES[code] ?? {}).length) return null;
  const cached = cache.get(code);
  if (cached && Date.now() < cached.until) return cached.value;
  if (!existsSync(databasePath)) return null;
  const database = new DatabaseSync(databasePath, { readOnly: true });
  try {
    const value = countryCatalogFrom(database, code);
    if (value) cache.set(code, { value, until: Date.now() + DIRECT_READ_TTL_MS });
    return value;
  } finally {
    database.close();
  }
}

/** Test seam. */
export function resetCountryCatalogs(): void {
  cache.clear();
}
