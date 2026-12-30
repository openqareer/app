/**
 * B921: снимок «открыто сейчас» по крупным городам страны. Город читается по индексу
 * (status, place_slug) короткими порциями; между порциями запрос закрыт (снимок базы отпущен)
 * и идёт пауза. Повторы Oracle — одна вакансия узла под разными сайтами — считаются один раз.
 */
import type { DatabaseSync } from 'node:sqlite';
import { setTimeout } from 'node:timers/promises';
import {
  reportCityAddresses,
  reportCitySlugs,
  type CountryReport,
  type ReportMarket,
} from '../../shared/foreignReport';
import { MIN_REPORT_SAMPLE } from '../../shared/marketReport';
import { parseSalaryLabel } from '../vacancies/catalogSalaryStats';
import { isShownRole } from '../vacancies/catalogLanguageListings';
import { boardHost } from './countryCatalog';
import { countryPoolPay } from './countryPoolPay';

export const REPORT_PORTION = 2_000;
const PORTION_PAUSE_MS = 50;
const TOP_ROLES = 10;

const ORACLE_JOB =
  /^https?:\/\/([^/]+\.oraclecloud\.com)\/.*\/(?:job|requisitions\/preview)\/([^/?#]+)/iu;

/** Узел и номер вакансии; номер един для узла (B910). `undefined` — не Oracle. */
export function oracleRepeatKey(url: string): string | undefined {
  const match = ORACLE_JOB.exec(url);
  return match ? `${match[1]!.toLowerCase()}|${match[2]}` : undefined;
}

export interface ReportReadOptions {
  readonly portion?: number;
  readonly pauseMs?: number;
}

interface Row {
  readonly key: string;
  readonly at: number;
  readonly company: string;
  readonly remote: number;
  readonly salary: string | null;
  readonly url: string;
  readonly role: string | null;
}

async function* cityRows(
  database: DatabaseSync,
  slug: string,
  { portion = REPORT_PORTION, pauseMs = PORTION_PAUSE_MS }: ReportReadOptions,
): AsyncGenerator<readonly Row[]> {
  const read = database.prepare(
    `SELECT entry_key AS key, published_ms AS at, company, is_remote AS remote,
            salary_label AS salary, source_url AS url, role_label AS role
       FROM catalog_entries
      WHERE status = 'active' AND path <> '' AND place_slug = ?1
        AND published_ms <= ?2 AND (published_ms < ?2 OR entry_key > ?3)
      ORDER BY published_ms DESC, entry_key ASC
      LIMIT ?4`,
  );
  let at = Number.MAX_SAFE_INTEGER;
  let key = '';
  for (;;) {
    const rows = read.all(slug, at, key, portion) as unknown as Row[];
    if (rows.length) yield rows;
    if (rows.length < portion) return;
    ({ at, key } = rows.at(-1)!);
    await setTimeout(pauseMs);
  }
}

/** Накопитель одного прохода; живёт только внутри `countryReportFrom`. */
function tally(market: ReportMarket) {
  const seen = new Set<string>();
  const companies = new Set<string>();
  const cities = new Map<string, number>();
  const roles = new Map<string, { label: string; count: number }>();
  const salaries: { label: string; source: string }[] = [];
  let openings = 0;
  let remote = 0;
  const add = (slug: string, row: Row): void => {
    const repeat = oracleRepeatKey(row.url);
    if (repeat) {
      if (seen.has(repeat)) return;
      seen.add(repeat);
    }
    openings += 1;
    remote += row.remote;
    cities.set(slug, (cities.get(slug) ?? 0) + 1);
    if (row.company) companies.add(row.company.toLowerCase());
    if (row.salary && market.pay && parseSalaryLabel(row.salary)?.sign === market.pay.sign)
      salaries.push({ label: row.salary, source: boardHost(row.url) });
    const role = market.roles ? row.role?.trim() : undefined;
    if (!role || !isShownRole(role)) return;
    const id = role.toLowerCase();
    const known = roles.get(id);
    roles.set(id, { label: known?.label ?? role, count: (known?.count ?? 0) + 1 });
  };
  const result = (readAt: string): CountryReport => {
    const pay = countryPoolPay(
      salaries.map((row) => row.label),
      readAt,
      salaries.map((row) => row.source),
    );
    return {
      readAt,
      openings,
      remote,
      companies: companies.size,
      cities: [...cities]
        .map(([slug, count]) => ({ slug, count }))
        .sort((a, b) => b.count - a.count),
      roles: [...roles.values()]
        .filter((role) => role.count >= MIN_REPORT_SAMPLE)
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
        .slice(0, TOP_ROLES),
      ...(pay ? { pay } : {}),
    };
  };
  return { add, result };
}

export async function countryReportFrom(
  database: DatabaseSync,
  market: ReportMarket,
  options: ReportReadOptions = {},
): Promise<CountryReport> {
  const total = tally(market);
  for (const slug of reportCitySlugs(market.code)) {
    for (const address of reportCityAddresses(slug))
      for await (const rows of cityRows(database, address, options))
        for (const row of rows) total.add(slug, row);
    await setTimeout(options.pauseMs ?? PORTION_PAUSE_MS);
  }
  return total.result(new Date().toISOString());
}
