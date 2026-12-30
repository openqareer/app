/** B921: готовые снимки стран в памяти веба; веб-запрос базу не читает. */
import type { CountryReport, ReportMarket } from '../../shared/foreignReport';

const cache = new Map<ReportMarket['code'], CountryReport>();

export function setCountryReport(code: ReportMarket['code'], report: CountryReport): void {
  cache.set(code, report);
}

export function cachedCountryReport(code: ReportMarket['code']): CountryReport | undefined {
  return cache.get(code);
}

/** Test seam. */
export function resetCountryReports(): void {
  cache.clear();
}
