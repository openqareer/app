/**
 * B803: страна работодателя — по каждой пятой порции вакансий раз в сутки: доля страны работодателя от
 * этого не меняется, а чтение впятеро короче.
 */
import { MATCH_ROW_SCANS, matchField } from '../matchRowTable';
import type { DatabaseSync } from 'node:sqlite';
import { schedulePersistedJob } from '../../maintenance/persistedJobSchedule';
import { marketSalaryCountry } from '../marketSalary/marketSalaryCountry';
import { writeCityTable } from './bundledCities';
import { EMPLOYER_TABLE_SQL } from './sqliteCities';
import { openEmployerWalk, type EmployerCounts, type SavedSize } from './employerCountryWalk';
import { dominantEmployerCountry, employerKey } from './vacancyCountryHint';

interface Log {
  info(details: Record<string, unknown>, message: string): void;
  error(details: Record<string, unknown>, message: string): void;
}
export interface EmployerPassOptions {
  readonly sliceRows?: number;
  readonly every?: number;
  readonly pause?: () => Promise<void>;
  readonly saveEveryMs?: number;
  readonly onSaved?: (save: SavedSize) => void;
}

const SLICE_ROWS = 200;
const EVERY = 5;
const PAUSE_MS = 50;
/** B901: позиция пишется по времени: порция на занятом диске идёт и секунды. */
const SAVE_EVERY_MS = 30_000;
/** Большая или долгая позиция пишется реже: запись синхронная. */
const HEAVY_SAVE_BYTES = 8 * 1024 * 1024;
const HEAVY_SAVE_MS = 200;
const HEAVY_SAVE_EVERY_MS = 120_000;
/** B916: было 20 мин — при перезапусках раз в 22 мин проход не успевал. */
const FIRST_RUN_MS = 90_000;
const INTERVAL_MS = 24 * 60 * 60_000;

const sliceSql = (
  rows: string,
): string => `SELECT ${matchField('projection', 'company')} AS company,
    ${matchField('projection', 'location')} AS location
  FROM (${rows})`;

function countEmployer(counts: EmployerCounts, company: string, country: string): void {
  const key = employerKey(company);
  const known = counts.get(key) ?? new Map<string, number>();
  known.set(country, (known.get(country) ?? 0) + 1);
  counts.set(key, known);
}

export async function computeEmployerCountries(
  database: DatabaseSync,
  options: EmployerPassOptions = {},
): Promise<Map<string, string>> {
  const { sliceRows = SLICE_ROWS, every = EVERY } = options;
  const pause = options.pause ?? (() => new Promise<void>((done) => setTimeout(done, PAUSE_MS)));
  let saveEveryMs = options.saveEveryMs ?? SAVE_EVERY_MS;
  const walk = openEmployerWalk(database);
  const { counts } = walk;
  let savedAt = Date.now();
  for (const [scan, { table, rows }] of MATCH_ROW_SCANS.entries()) {
    if (scan < walk.scan) continue;
    const { last } = database
      .prepare(`SELECT coalesce(max(rowid), 0) AS last FROM ${table}`)
      .get() as { last: number };
    const slice = database.prepare(sliceSql(rows));
    const first = scan === walk.scan ? walk.from : 0;
    for (let from = first; from < last; from += sliceRows * every) {
      if (from > 0) await pause();
      const found = slice.all(from, from + sliceRows) as {
        company: string | null;
        location: string | null;
      }[];
      for (const { company, location } of found) {
        const country = company ? marketSalaryCountry(location) : undefined;
        if (company && country) countEmployer(counts, company, country);
      }
      if (Date.now() - savedAt >= saveEveryMs) {
        const save = walk.save(scan, from + sliceRows * every);
        options.onSaved?.(save);
        if (save.bytes > HEAVY_SAVE_BYTES || save.ms > HEAVY_SAVE_MS) {
          saveEveryMs = Math.max(saveEveryMs, HEAVY_SAVE_EVERY_MS);
        }
        savedAt = Date.now();
      }
    }
  }
  walk.finish();
  return new Map(
    [...counts].flatMap(([key, known]) => {
      const country = dominantEmployerCountry(known);
      return country ? [[key, country] as const] : [];
    }),
  );
}

export function writeEmployerCountries(
  database: DatabaseSync,
  countries: ReadonlyMap<string, string>,
): void {
  database.exec(EMPLOYER_TABLE_SQL);
  const insert = database.prepare('INSERT INTO employer_countries VALUES (?, ?)');
  database.exec('BEGIN IMMEDIATE');
  try {
    database.exec('DELETE FROM employer_countries');
    for (const [employer, country] of countries) insert.run(employer, country);
    database.exec('COMMIT');
  } catch (error: unknown) {
    database.exec('ROLLBACK');
    throw error;
  }
}

export function scheduleEmployerCountryJob(database: DatabaseSync, log: Log): () => void {
  const run = async (): Promise<boolean> => {
    const started = Date.now();
    try {
      const cities = writeCityTable(database);
      let logged = false;
      const countries = await computeEmployerCountries(database, {
        // Одна строка на запуск: размер и время первой записи.
        onSaved: (save) => {
          if (!logged) log.info({ ...save }, 'employer-countries-position-saved');
          logged = true;
        },
      });
      writeEmployerCountries(database, countries);
      log.info(
        { ms: Date.now() - started, employers: countries.size, cities },
        'employer-countries-written',
      );
      return true;
    } catch (error: unknown) {
      log.error(
        {
          errorName: error instanceof Error ? error.name : 'UnknownError',
          ms: Date.now() - started,
        },
        'employer-countries-failed',
      );
      return false;
    }
  };
  return schedulePersistedJob(database, log, {
    job: 'employer-countries',
    heavy: 'short',
    firstRunMs: FIRST_RUN_MS,
    intervalMs: INTERVAL_MS,
    run,
  });
}
