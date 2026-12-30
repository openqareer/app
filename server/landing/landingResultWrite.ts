/**
 * B649-5: запись итогов лендинга порциями. До этого главный поток получал всю
 * структуру из потока (~50 тыс. источников, зарплаты, фишки) и писал каждую
 * таблицу одной транзакцией «DELETE всё + INSERT» — перед двумя heap OOM 14–15.11.
 * Теперь пишет сам поток своим соединением-писателем: замена по ключу
 * короткими транзакциями, затем порционное удаление строк прошлого расчёта.
 */
import type { DatabaseSync } from 'node:sqlite';
import { pauseClusterWrite } from '../vacancies/clusterWritePause';
import type { WindowedReadOptions } from '../data/windowedRead';
import { catalogSourcesOf, readPoolCounts } from '../vacancies/catalogSources';
import { computeCatalogSalaryStats } from '../vacancies/catalogSalaryStatsStore';
import { computeCatalogChips, writeCatalogChips } from '../vacancies/catalogChipStore';
import {
  computeCatalogSectionFacts,
  SECTION_FACTS_TABLE_SQL,
  type SectionFacts,
} from '../vacancies/catalogSectionFacts';
import { computeLandingStats, writeLandingStats } from './landingStatsJob';
import {
  addWindows,
  countingWindows,
  landingWindowOptions,
  NO_WINDOWS,
  phaseMaxRows,
  type WindowTotals,
} from './landingWindows';

export const LANDING_WRITE_PORTION = 1_000;

export interface KeyedTable {
  readonly table: 'catalog_sources' | 'catalog_salary_stats' | 'catalog_section_facts';
  readonly keyColumn: string;
  readonly valueColumn: string;
}

export interface PortionOptions {
  readonly portion?: number;
  readonly pause?: () => void;
  readonly onPortion?: (size: number) => void;
}

export interface PortionReport {
  readonly written: number;
  readonly removed: number;
  readonly transactions: number;
}

function inTransaction(database: DatabaseSync, work: () => void): void {
  database.exec('BEGIN IMMEDIATE');
  try {
    work();
    database.exec('COMMIT');
  } catch (error: unknown) {
    database.exec('ROLLBACK');
    throw error;
  }
}

/** Таблица остаётся читаемой всё время: старые строки уходят только в конце. */
export function replaceKeyedRowsInPortions(
  database: DatabaseSync,
  { table, keyColumn, valueColumn }: KeyedTable,
  rows: ReadonlyArray<readonly [string, string | number]>,
  computedAt: string,
  { portion = LANDING_WRITE_PORTION, pause = pauseClusterWrite, onPortion }: PortionOptions = {},
): PortionReport {
  const upsert = database.prepare(
    `INSERT INTO ${table} (${keyColumn}, ${valueColumn}, computed_at) VALUES (?, ?, ?)
     ON CONFLICT(${keyColumn}) DO UPDATE SET ${valueColumn} = excluded.${valueColumn},
       computed_at = excluded.computed_at`,
  );
  const prune = database.prepare(
    `DELETE FROM ${table} WHERE rowid IN
       (SELECT rowid FROM ${table} WHERE computed_at <> ? LIMIT ?)`,
  );
  let transactions = 0;
  for (let start = 0; start < rows.length; start += portion) {
    if (transactions > 0) pause();
    const slice = rows.slice(start, start + portion);
    inTransaction(database, () => {
      for (const [key, value] of slice) upsert.run(key, value, computedAt);
    });
    onPortion?.(slice.length);
    transactions += 1;
  }
  let removed = 0;
  for (;;) {
    if (transactions > 0) pause();
    let changes = 0;
    inTransaction(database, () => {
      changes = Number(prune.run(computedAt, portion).changes);
    });
    transactions += 1;
    removed += changes;
    if (changes < portion) break;
  }
  return { written: rows.length, removed, transactions };
}

const SOURCES_TABLE_SQL = `CREATE TABLE IF NOT EXISTS catalog_sources (
  source_id TEXT PRIMARY KEY, vacancy_count INTEGER NOT NULL, computed_at TEXT NOT NULL) STRICT`;
const SALARY_TABLE_SQL = `CREATE TABLE IF NOT EXISTS catalog_salary_stats (
  list_key TEXT PRIMARY KEY, payload TEXT NOT NULL, computed_at TEXT NOT NULL) STRICT`;

export interface LandingWriteSummary {
  readonly active: number;
  readonly rows: number;
  readonly sources: PortionReport;
  readonly salaryStats: PortionReport;
  readonly chips: Record<string, number>;
  /** Прод 10.12: где уходит время и чтение запуска (мс по фазам). */
  readonly phasesMs: Record<Phase, number>;
  /** B1000: по самому долгому окну видно, сколько фаза держала снимок. */
  readonly windows: Record<ReadPhase, WindowTotals>;
}

type ReadPhase = 'counts' | 'stats' | 'salary' | 'chips' | 'sections';
type Phase = ReadPhase | 'write';

/** Время фаз запуска для журнала: `write` копит и запись таблиц, и фишки. */
function phaseTimer() {
  const spent: Record<Phase, number> = {
    counts: 0,
    stats: 0,
    salary: 0,
    chips: 0,
    sections: 0,
    write: 0,
  };
  return {
    time<T>(phase: Phase, work: () => T): T {
      const started = Date.now();
      try {
        return work();
      } finally {
        spent[phase] += Date.now() - started;
      }
    },
    ms: (): Record<Phase, number> => ({ ...spent }),
  };
}

/** B1000: настройки окон каждой фазы и их счёт для журнала. */
function phaseWindows(options: WindowedReadOptions) {
  const totals: Record<ReadPhase, WindowTotals> = {
    counts: NO_WINDOWS,
    stats: NO_WINDOWS,
    salary: NO_WINDOWS,
    chips: NO_WINDOWS,
    sections: NO_WINDOWS,
  };
  const rounded = (total: WindowTotals): WindowTotals => ({
    ...total,
    maxMs: Math.round(total.maxMs),
    gapMs: Math.round(total.gapMs),
  });
  return {
    of: (phase: ReadPhase): WindowedReadOptions =>
      countingWindows({ maxRows: phaseMaxRows(phase), ...options }, (window) => {
        totals[phase] = addWindows(totals[phase], window);
      }),
    totals: (): Record<ReadPhase, WindowTotals> => ({
      counts: rounded(totals.counts),
      stats: rounded(totals.stats),
      salary: rounded(totals.salary),
      chips: rounded(totals.chips),
      sections: rounded(totals.sections),
    }),
  };
}

/** B889: данные раздела для блоков под списком; строка на раздел, прежние уходят в конце. */
function writeSectionFacts(
  writer: DatabaseSync,
  sections: ReadonlyMap<string, SectionFacts>,
  computedAt: string,
): void {
  writer.exec(SECTION_FACTS_TABLE_SQL);
  const rows = [...sections].map(([key, value]) => [key, JSON.stringify(value)] as const);
  replaceKeyedRowsInPortions(
    writer,
    { table: 'catalog_section_facts', keyColumn: 'list_key', valueColumn: 'payload' },
    rows,
    computedAt,
  );
}

/** Все чтения главной по фазам. */
function readLanding(
  reader: DatabaseSync,
  now: Date,
  phases: ReturnType<typeof phaseTimer>,
  windows: ReturnType<typeof phaseWindows>,
) {
  const pool = phases.time('counts', () => readPoolCounts(reader, windows.of('counts')));
  const landing = phases.time('stats', () =>
    computeLandingStats(reader, now, { ...windows.of('stats'), pool }),
  );
  const sources = catalogSourcesOf(pool);
  const salary = phases.time('salary', () =>
    computeCatalogSalaryStats(reader, windows.of('salary')),
  );
  const chips = phases.time('chips', () =>
    computeCatalogChips(reader, now.getTime(), windows.of('chips')),
  );
  const sections = phases.time('sections', () =>
    computeCatalogSectionFacts(reader, now, windows.of('sections')),
  );
  return { landing, sources, salary, chips, sections };
}

/**
 * Считает на `reader`, пишет на `writer` (в потоке это два соединения: снимок
 * читателя закрыт до записи). Наружу — только сводка для журнала.
 */
export function computeAndWriteLanding(
  reader: DatabaseSync,
  openWriter: () => DatabaseSync,
  nowMs: number,
  closeReader: () => void = () => undefined,
  read: WindowedReadOptions = {},
): LandingWriteSummary {
  const now = new Date(nowMs);
  const phases = phaseTimer();
  const windows = phaseWindows(landingWindowOptions(reader, read) ?? read);
  const { landing, sources, salary, chips, sections } = readLanding(reader, now, phases, windows);
  closeReader();
  const writer = openWriter();
  const computedAt = now.toISOString();
  writeLandingStats(writer, landing, now);
  writer.exec(SOURCES_TABLE_SQL);
  writer.exec(SALARY_TABLE_SQL);
  const sourcesTable: KeyedTable = {
    table: 'catalog_sources',
    keyColumn: 'source_id',
    valueColumn: 'vacancy_count',
  };
  const salaryTable: KeyedTable = {
    table: 'catalog_salary_stats',
    keyColumn: 'list_key',
    valueColumn: 'payload',
  };
  const sourceRows = sources.map((row) => [row.sourceId, row.count] as const);
  const salaryRows = [...salary].map(([key, value]) => [key, JSON.stringify(value)] as const);
  const sourcesReport = phases.time('write', () =>
    replaceKeyedRowsInPortions(writer, sourcesTable, sourceRows, computedAt),
  );
  const salaryReport = phases.time('write', () =>
    replaceKeyedRowsInPortions(writer, salaryTable, salaryRows, computedAt),
  );
  const chipsReport = phases.time('write', () => writeCatalogChips(writer, chips, now));
  phases.time('write', () => writeSectionFacts(writer, sections, computedAt));
  return {
    active: landing.activeCount,
    rows: landing.vacancies.length,
    sources: sourcesReport,
    salaryStats: salaryReport,
    chips: { ...chipsReport },
    phasesMs: phases.ms(),
    windows: windows.totals(),
  };
}
