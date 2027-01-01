/**
 * Yearly vacancy market report: the single living page `/reports`.
 *
 * Computed by the maintenance process from the deduplicated catalog
 * (`catalog_entries`: one row per vacancy cluster) and the cluster salary
 * evidence, over the vacancies first published since 1 January of the year.
 * Only ranges with an explicit provider period enter a median
 * (`parseSalaryRangeEvidence`, the /salaries rule); every figure needs a
 * sample of at least MIN_REPORT_SAMPLE, otherwise it is not published.
 */
import type { DatabaseSync } from 'node:sqlite';
import { catalogSourceCategory, catalogSourceView } from '../../shared/catalogSources';
import { syncSection } from '../observability/syncSections';
import { parseSalaryRangeEvidence } from '../salaryMarket/salaryMarketRanges';
import { nextTurn } from '../data/chunkedRows';
import { readCatalogSources } from '../vacancies/catalogSources';
import { readSalaryMarketIndex } from '../salaryMarket/salaryMarketSnapshot';
import { VACANCY_CLUSTERS_TABLE } from '../data/sqliteSchema';
import type { ReportPause } from './marketReportPause';
import { openYearWalk, type Accumulator, type YearWalk } from './marketReportWalk';
import type { PublicPage } from '../../shared/publicPages';
import {
  MARKET_REPORTS_ROOT,
  MIN_NEW_YEAR_RANGES,
  MIN_REPORT_SAMPLE,
  marketReportTitle,
  type MarketDashboardExtras,
  type MarketReport,
  type MarketReportSalaryGroup,
} from '../../shared/marketReport';

/** `month` is the legacy column name: it now holds the year (`2026`). */
export const MARKET_REPORTS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS market_reports (
  month TEXT PRIMARY KEY,
  report_json TEXT NOT NULL,
  created_at TEXT NOT NULL
) STRICT`;

const TOP_ROLES = 10;
const BATCH = 200;
/** B901: позиция и приращения ролей пишутся раз в столько порций (до 2 000 ролей за запись). */
const SAVE_EVERY_BATCHES = 10;

function yearBounds(year: string): { from: number; to: number } {
  const y = Number(year);
  return { from: Date.UTC(y, 0, 1), to: Date.UTC(y + 1, 0, 1) };
}

/** Медиана по счётчикам значений: как по отсортированному списку из `total` чисел. */
function median(counts: ReadonlyMap<number, number>, total: number): number {
  const sorted = [...counts].sort((a, b) => a[0] - b[0]);
  const at = (position: number): number => {
    let seen = 0;
    for (const [value, count] of sorted) {
      seen += count;
      if (position < seen) return value;
    }
    return sorted.at(-1)![0];
  };
  return (at(Math.floor((total - 1) / 2)) + at(Math.floor(total / 2))) / 2;
}

function round(value: number): number {
  return value >= 10_000 ? Math.round(value / 100) * 100 : Math.round(value);
}

interface Row {
  readonly cluster_id: string;
  readonly is_remote: number;
  readonly role_slug: string | null;
  readonly role_label: string | null;
  readonly source_count: number;
  readonly salary_json: string | null;
}

function add(acc: Accumulator, row: Row): void {
  acc.vacancies += 1;
  acc.records += row.source_count;
  acc.remote += row.is_remote;
  if (row.role_slug) {
    const role = acc.roles.get(row.role_slug) ?? {
      label: row.role_label ?? row.role_slug,
      count: 0,
    };
    acc.roles.set(row.role_slug, { ...role, count: role.count + 1 });
  }
  const range = parseSalaryRangeEvidence(row.salary_json);
  if (typeof range === 'string') return;
  acc.withPeriodisedRange += 1;
  const key = `${range.currency}|${range.period}`;
  // Local accumulator of one computation: appending in place keeps it linear.
  const group = acc.ranges.get(key) ?? {
    currency: range.currency,
    period: range.period,
    sample: 0,
    low: new Map<number, number>(),
    high: new Map<number, number>(),
  };
  group.sample += 1;
  group.low.set(range.from, (group.low.get(range.from) ?? 0) + 1);
  group.high.set(range.to, (group.high.get(range.to) ?? 0) + 1);
  acc.ranges.set(key, group);
}

function salaryGroups(acc: Accumulator): {
  groups: MarketReportSalaryGroup[];
  hidden: number;
} {
  const all = [...acc.ranges.values()];
  const groups = all
    .filter((group) => group.sample >= MIN_REPORT_SAMPLE)
    .map((group) => ({
      currency: group.currency,
      period: group.period as MarketReportSalaryGroup['period'],
      sample: group.sample,
      medianLow: round(median(group.low, group.sample)),
      medianHigh: round(median(group.high, group.sample)),
    }))
    .sort((a, b) => b.sample - a.sample || a.currency.localeCompare(b.currency));
  return { groups, hidden: all.length - groups.length };
}

export interface MarketReportOptions {
  readonly saveEveryBatches?: number;
  /** B1000: ожидание между порциями; перед ним пишется позиция. */
  readonly pause?: ReportPause;
}

/** Обход с сохранённой позиции до конца года; ожидание — только когда порция уже учтена. */
async function walkYear(
  walk: YearWalk,
  readBatch: (cursor: string) => Row[],
  { saveEveryBatches = SAVE_EVERY_BATCHES, pause }: MarketReportOptions,
): Promise<void> {
  let { cursor } = walk;
  let unsaved = 0;
  const save = () => {
    if (unsaved > 0) walk.save(cursor);
    unsaved = 0;
  };
  for (;;) {
    await pause?.(save);
    const rows = readBatch(cursor);
    for (const row of rows) add(walk.acc, row);
    cursor = rows.at(-1)?.cluster_id ?? cursor;
    unsaved += 1;
    if (rows.length < BATCH) break;
    if (unsaved >= saveEveryBatches) save();
    await nextTurn();
  }
  save();
  // Дальше пауз нет: после `finish` готовый отчёт есть только в памяти до записи.
  await pause?.();
}

/**
 * Reads the year in batches of BATCH rows; maintenance process only.
 * B761: between batches the loop takes other work — in one piece the walk held it for 3 minutes.
 */
export async function computeMarketReport(
  database: DatabaseSync,
  year: string,
  now: Date,
  options: MarketReportOptions = {},
): Promise<MarketReport> {
  database.exec(VACANCY_CLUSTERS_TABLE);
  const { from, to } = yearBounds(year);
  const read = database.prepare(
    `SELECT e.cluster_id, e.is_remote, e.role_slug, e.role_label, e.source_count,
            json_extract(c.cluster_json, '$.salary') AS salary_json
       FROM catalog_entries e LEFT JOIN vacancy_clusters c ON c.id = e.cluster_id
      WHERE e.cluster_id > ? AND e.published_ms >= ? AND e.published_ms < ?
      ORDER BY e.cluster_id LIMIT ${BATCH}`,
  );
  const walk = openYearWalk(database, year, now);
  const { acc } = walk;
  if (!walk.resumed) await walk.roles.clear(options.pause);
  await walkYear(walk, (cursor) => read.all(cursor, from, to) as unknown as Row[], options);
  const topRoles = await walk.roles.top(MIN_REPORT_SAMPLE, TOP_ROLES);
  walk.finish();
  await walk.roles.clear();
  const { groups, hidden } = salaryGroups(acc);
  return {
    year,
    generatedAt: now.toISOString().slice(0, 10),
    vacancies: acc.vacancies,
    sourceRecords: acc.records,
    remote: acc.vacancies >= MIN_REPORT_SAMPLE ? acc.remote : undefined,
    withPeriodisedRange: acc.withPeriodisedRange,
    salaryGroups: groups,
    hiddenSalaryGroups: hidden,
    topRoles,
  };
}

export function writeMarketReport(database: DatabaseSync, report: MarketReport): void {
  database.exec(MARKET_REPORTS_TABLE_SQL);
  database
    .prepare(
      `INSERT INTO market_reports (month, report_json, created_at) VALUES (?, ?, ?)
       ON CONFLICT(month) DO UPDATE SET report_json = excluded.report_json, created_at = excluded.created_at`,
    )
    .run(report.year, JSON.stringify(report), report.generatedAt);
}

function tableExists(database: DatabaseSync): boolean {
  return Boolean(
    database
      .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'market_reports'")
      .get(),
  );
}

/** Newest first. Works on a read-only handle: a missing table is no reports. */
export function readMarketReports(database: DatabaseSync): MarketReport[] {
  if (!tableExists(database)) return [];
  const rows = database
    .prepare('SELECT report_json FROM market_reports WHERE length(month) = 4 ORDER BY month DESC')
    .all() as Array<{ report_json: string }>;
  return rows.flatMap((row) => {
    try {
      return [JSON.parse(row.report_json) as MarketReport];
    } catch {
      return [];
    }
  });
}

/**
 * Newest first; the first one is the year every surface shows. A year below the sample floor is
 * not published, and a year that has just begun waits behind the previous one until it has enough
 * ranges: on 1 January its medians would describe a single day.
 */
export function publishableReports(reports: readonly MarketReport[]): MarketReport[] {
  const published = reports.filter((report) => report.vacancies >= MIN_REPORT_SAMPLE);
  const ready = published.findIndex((report) => report.withPeriodisedRange >= MIN_NEW_YEAR_RANGES);
  if (ready >= 0) return published.slice(ready);
  return published.length > 1 ? published.slice(1) : published;
}

/** The only public page: the report of the newest published year. */
export function reportPages(reports: readonly MarketReport[]): PublicPage[] {
  const latest = publishableReports(reports)[0];
  if (!latest) return [];
  return [
    {
      path: MARKET_REPORTS_ROOT,
      title: marketReportTitle(latest.year),
      description: `Сколько вакансий сейчас в каталоге OpenQareer, доля удалённых, медианы зарплатных вилок и роли с наибольшим спросом в ${latest.year} году.`,
      updatedAt: latest.generatedAt,
      group: 'Отчёты о рынке',
    },
  ];
}

export function marketReportPages(database: DatabaseSync): PublicPage[] {
  return reportPages(readMarketReports(database));
}

/**
 * Maintenance tick: rebuilds the current year once a day. In the first ten days of January
 * the finished year is rebuilt once more so its last figures are closed. Old monthly rows
 * (the retired per-month pages) are dropped. Returns how many reports it wrote.
 */
export async function refreshMarketReports(
  database: DatabaseSync,
  now: Date,
  options: Pick<MarketReportOptions, 'pause'> = {},
): Promise<number> {
  database.exec(MARKET_REPORTS_TABLE_SQL);
  database.exec(VACANCY_CLUSTERS_TABLE);
  database.exec('DELETE FROM market_reports WHERE length(month) <> 4');
  const today = now.toISOString().slice(0, 10);
  const year = String(now.getUTCFullYear());
  const closing = now.getUTCMonth() === 0 && now.getUTCDate() <= 10 ? String(Number(year) - 1) : '';
  const created = (key: string): string | undefined =>
    (
      database.prepare('SELECT created_at FROM market_reports WHERE month = ?').get(key) as
        { created_at: string } | undefined
    )?.created_at;
  let written = 0;
  if (created(year) !== today) {
    const report = await computeMarketReport(database, year, now, options);
    if (report.vacancies >= MIN_REPORT_SAMPLE) {
      writeMarketReport(database, report);
      written += 1;
    }
  }
  // A closing rebuild already happened if the stored copy is dated in the new year.
  if (closing && !(created(closing) ?? '').startsWith(year) && created(closing) !== undefined) {
    writeMarketReport(database, await computeMarketReport(database, closing, now, options));
    written += 1;
  }
  return written;
}

function tableNameExists(database: DatabaseSync, name: string): boolean {
  return Boolean(
    database.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name),
  );
}

/** B840: по одному снимку за такт и под именем: разбор 30 снимков одним куском держал поток. */
async function collectSkills90d(
  database: DatabaseSync,
): Promise<Array<{ name: string; mentions: number }>> {
  if (!tableNameExists(database, 'salary_market_snapshots')) return [];
  const roles = database
    .prepare('SELECT role FROM salary_market_snapshots ORDER BY rowid LIMIT 30')
    .all() as Array<{ role: string }>;
  const one = database.prepare('SELECT payload FROM salary_market_snapshots WHERE role = ?');
  const totals = new Map<string, number>();
  for (const { role } of roles) {
    await nextTurn();
    syncSection('market:skills-snapshot', () => addSkills(totals, one.get(role)));
  }
  return [...totals.entries()]
    .map(([name, mentions]) => ({ name, mentions }))
    .sort((a, b) => b.mentions - a.mentions)
    .slice(0, 12);
}

function addSkills(totals: Map<string, number>, row: unknown): void {
  const payload = (row as { payload?: string } | undefined)?.payload;
  if (typeof payload !== 'string') return;
  try {
    const parsed = JSON.parse(payload) as { skills?: Array<{ name?: string; count?: number }> };
    if (!Array.isArray(parsed.skills)) return;
    for (const skill of parsed.skills.slice(0, 10)) {
      if (typeof skill.name === 'string' && typeof skill.count === 'number' && skill.count > 0) {
        totals.set(skill.name, (totals.get(skill.name) ?? 0) + skill.count);
      }
    }
  } catch {
    /* Skip malformed snapshot row cleanly. */
  }
}

function summarizeSourceGroups(
  sources: ReadonlyArray<{ readonly sourceId: string; readonly count: number }>,
) {
  const groupMap = new Map<string, { count: number; sources: number }>();
  let activePoolVacancies = 0;
  for (const row of sources) {
    activePoolVacancies += row.count;
    const category =
      catalogSourceCategory(row.sourceId) ??
      (row.sourceId.includes('hh')
        ? 'hh.ru'
        : row.sourceId.includes('linkedin')
          ? 'LinkedIn'
          : 'Открытые ленты и доски');
    const prev = groupMap.get(category) ?? { count: 0, sources: 0 };
    groupMap.set(category, { count: prev.count + row.count, sources: prev.sources + 1 });
  }
  const sourceGroups = [...groupMap.entries()]
    .map(([category, info]) => ({ category, ...info }))
    .sort((a, b) => b.count - a.count);
  const topSources = sources.slice(0, 8).map((row) => ({
    name: catalogSourceView(row.sourceId, row.count).name,
    count: row.count,
  }));
  return { activePoolVacancies, sourceGroups, topSources };
}

/** Lightweight read of prepared analytics tables for the 2026 dashboard. */
export async function readMarketDashboardExtras(
  database: DatabaseSync,
  now: Date = new Date(),
): Promise<MarketDashboardExtras | null> {
  const sources = await readCatalogSources(database);
  await nextTurn();
  const salaryIndex = syncSection('market:salary-index', () => readSalaryMarketIndex(database));
  const topSkills = await collectSkills90d(database);
  if (sources.length === 0 && salaryIndex.length === 0 && topSkills.length === 0) return null;
  const { activePoolVacancies, sourceGroups, topSources } = syncSection(
    'market:source-groups',
    () => summarizeSourceGroups(sources),
  );
  const topSalaryRoles = [...salaryIndex]
    .sort(
      (a, b) =>
        Number(Boolean(b.indexable)) - Number(Boolean(a.indexable)) || b.sampleSize - a.sampleSize,
    )
    .slice(0, 10)
    .map((entry) => ({
      role: entry.role,
      label: entry.roleLabel,
      sampleSize: entry.sampleSize,
      indexable: Boolean(entry.indexable),
    }));
  return {
    updatedAt: now.toISOString().slice(0, 10),
    activePoolVacancies,
    sourcesCount: sources.length,
    sourceGroups,
    topSources,
    topSalaryRoles,
    topSkills,
  };
}
