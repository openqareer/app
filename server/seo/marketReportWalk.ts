/**
 * B901: позиция и накопленное обхода года для отчёта о рынке. Обход 2,55 млн карточек шёл
 * около 50 минут и начинался заново после каждого перезапуска: на проде отчёт не досчитывался
 * двое суток, а карты сайта ждали его в том же задании.
 */
import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor, type PassCursor } from '../maintenance/passCursor';

export interface Accumulator {
  vacancies: number;
  records: number;
  remote: number;
  withPeriodisedRange: number;
  roles: Map<string, { label: string; count: number }>;
  ranges: Map<string, { currency: string; period: string; low: number[]; high: number[] }>;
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
const CALCULATION_VERSION = '1';

/** Отчёт датирован днём расчёта: обход другого дня не продолжается. */
const utcDay = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

interface Saved {
  readonly startedMs: number;
  readonly cursor: string;
  readonly totals: Pick<Accumulator, 'vacancies' | 'records' | 'remote' | 'withPeriodisedRange'>;
  readonly roles: ReadonlyArray<[string, { label: string; count: number }]>;
  readonly ranges: ReadonlyArray<
    [string, { currency: string; period: string; low: number[]; high: number[] }]
  >;
}

/** `null` — обход закончен, продолжать нечего. */
function isSaved(value: unknown): value is Saved | null {
  if (value === null) return true;
  const saved = value as Partial<Saved> | undefined;
  return (
    typeof saved?.startedMs === 'number' &&
    typeof saved.cursor === 'string' &&
    Array.isArray(saved.roles) &&
    Array.isArray(saved.ranges)
  );
}

export interface YearWalk {
  readonly cursor: string;
  readonly acc: Accumulator;
  save(cursor: string): void;
  finish(): void;
}

export function openYearWalk(database: DatabaseSync, year: string, now: Date): YearWalk {
  const store: PassCursor<Saved | null> = createPassCursor(database, {
    name: `market-report-${year}`,
    version: CALCULATION_VERSION,
    accepts: isSaved,
  });
  const saved = store.load();
  const resume = saved && utcDay(saved.startedMs) === utcDay(now.getTime()) ? saved : undefined;
  const acc: Accumulator = resume
    ? { ...resume.totals, roles: new Map(resume.roles), ranges: new Map(resume.ranges) }
    : emptyAccumulator();
  const startedMs = resume?.startedMs ?? now.getTime();
  return {
    cursor: resume?.cursor ?? '',
    acc,
    save: (cursor) => {
      const { roles, ranges, ...totals } = acc;
      store.save({ startedMs, cursor, totals, roles: [...roles], ranges: [...ranges] });
    },
    finish: () => store.save(null),
  };
}
