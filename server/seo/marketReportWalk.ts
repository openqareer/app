/**
 * B901: позиция и накопленное обхода года для отчёта о рынке. Обход 2,55 млн карточек шёл
 * около 50 минут и начинался заново после каждого перезапуска: на проде отчёт не досчитывался
 * двое суток, а карты сайта ждали его в том же задании.
 */
import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor, type PassCursor } from '../maintenance/passCursor';
import { openRoleTable } from './marketReportRoles';

export interface Accumulator {
  vacancies: number;
  records: number;
  remote: number;
  withPeriodisedRange: number;
  /** Только приращения с прошлой записи; накопленное — в `market_report_roles`. */
  roles: Map<string, { label: string; count: number }>;
  ranges: Map<string, RangeGroup>;
}

/** Значение вилки → сколько раз встретилось: медиане порядок вилок не нужен. */
export type Counts = Map<number, number>;

export interface RangeGroup {
  currency: string;
  period: string;
  sample: number;
  low: Counts;
  high: Counts;
}

interface SavedRange {
  readonly currency: string;
  readonly period: string;
  readonly sample: number;
  readonly low: ReadonlyArray<[number, number]>;
  readonly high: ReadonlyArray<[number, number]>;
}

export function emptyAccumulator(): Accumulator {
  return {
    vacancies: 0,
    records: 0,
    remote: 0,
    withPeriodisedRange: 0,
    roles: new Map(),
    ranges: new Map(),
  };
}

/** Поменялось правило подсчёта — поднять: начатый обход не продолжается. */
const CALCULATION_VERSION = '3';

/**
 * B916: было «тот же день по UTC» — обход на несколько часов, прерванный выкаткой после
 * полуночи, начинался с нуля и держал за собой остальные длинные задания очереди.
 * Старше двух суток позиция не годится: отчёт датирован днём, когда досчитан.
 */
const RESUME_MAX_AGE_MS = 48 * 60 * 60_000;

interface Saved {
  readonly startedMs: number;
  readonly cursor: string;
  readonly totals: Pick<Accumulator, 'vacancies' | 'records' | 'remote' | 'withPeriodisedRange'>;
  readonly ranges: ReadonlyArray<[string, SavedRange]>;
}

/** `null` — обход закончен, продолжать нечего. */
function isSaved(value: unknown): value is Saved | null {
  if (value === null) return true;
  const saved = value as Partial<Saved> | undefined;
  return (
    typeof saved?.startedMs === 'number' &&
    typeof saved.cursor === 'string' &&
    Array.isArray(saved.ranges)
  );
}

export interface YearWalk {
  readonly cursor: string;
  /** Ложь: обход начинается с начала, остатки прежнего надо убрать. */
  readonly resumed: boolean;
  readonly acc: Accumulator;
  readonly roles: ReturnType<typeof openRoleTable>;
  /** Позиция и приращения ролей пишутся вместе: обрыв не удваивает и не теряет счёт. */
  save(cursor: string): void;
  finish(): void;
}

function restored(saved: Saved): Accumulator {
  const ranges = saved.ranges.map(([key, range]): [string, RangeGroup] => [
    key,
    { ...range, low: new Map(range.low), high: new Map(range.high) },
  ]);
  return { ...saved.totals, roles: new Map(), ranges: new Map(ranges) };
}

const savedRanges = (ranges: Accumulator['ranges']): Saved['ranges'] =>
  [...ranges].map(([key, range]) => [
    key,
    { ...range, low: [...range.low], high: [...range.high] },
  ]);

export function openYearWalk(database: DatabaseSync, year: string, now: Date): YearWalk {
  const store: PassCursor<Saved | null> = createPassCursor(database, {
    name: `market-report-${year}`,
    version: CALCULATION_VERSION,
    accepts: isSaved,
  });
  const roleTable = openRoleTable(database, year);
  const saved = store.load();
  const resume = saved && now.getTime() - saved.startedMs < RESUME_MAX_AGE_MS ? saved : undefined;
  const acc = resume ? restored(resume) : emptyAccumulator();
  const startedMs = resume?.startedMs ?? now.getTime();
  return {
    cursor: resume?.cursor ?? '',
    resumed: Boolean(resume),
    acc,
    roles: roleTable,
    save: (cursor) => {
      const { roles, ranges, ...totals } = acc;
      database.exec('BEGIN IMMEDIATE');
      try {
        roleTable.add(roles);
        store.save({ startedMs, cursor, totals, ranges: savedRanges(ranges) });
        database.exec('COMMIT');
      } catch (error: unknown) {
        database.exec('ROLLBACK');
        throw error;
      }
      roles.clear();
    },
    finish: () => store.save(null),
  };
}
