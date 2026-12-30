/**
 * B978: разовое заполнение городов карточек. `OPENQAREER_CITY_SECTIONS`: `off` (по умолчанию)
 * ничего, `fill:<карточек>` заполняет столько и встаёт с замером места, `fill` — до конца,
 * `on` — до конца, и разделы читают таблицу. `stop` перестаёт вести таблицу, строки остаются.
 * Место прохода лежит в базе.
 */
import { existsSync } from 'node:fs';
import type { DatabaseSync } from 'node:sqlite';
import { busyHeavyReads } from '../../maintenance/heavyReads/runHeavyRead';
import { walPressureHigh } from '../../maintenance/walPressure';
import { readDiskCapacity } from '../diskCapacity';
import { poolRoom } from '../diskGuard';
import { BACKUP_CGROUP } from '../poolCompactSchedule';
import { createWalGate } from '../textFillGuard';
import {
  CITY_ENTRIES_SCHEMA,
  fillCursor,
  openingPlaces,
  stopCityEntries,
  writeCityEntries,
  type FillPosition,
} from './cityEntriesTable';

export type CitySectionsMode =
  { readonly kind: 'off' | 'on' | 'stop' } | { readonly kind: 'fill'; readonly cards?: number };

export function citySectionsMode(value: string | undefined): CitySectionsMode {
  if (value === 'on' || value === 'fill' || value === 'stop') return { kind: value };
  const cards = Number(/^fill:([1-9]\d{0,8})$/u.exec(value ?? '')?.[1]);
  return cards ? { kind: 'fill', cards } : { kind: 'off' };
}

export const MAX_PORTION = 1_000;
const MIN_PORTION = 25;
export const MAX_LOCK_MS = 200;
/** Записи в порции встают раньше предела: последняя карточка и фиксация ещё впереди. */
const LOCK_BUDGET_MS = 120;
const FIRST_STEP_MS = 5 * 60_000;
const PAUSE_MS = 1_000;
const WAIT_MS = 30_000;
const WAL_STOP_MB = 512;
const WAL_RESUME_MB = 400;
const ROOM_START_MB = 13.5 * 1024;
const ROOM_STOP_MB = 13 * 1024;
const REPORT_EVERY_STEPS = 100;

export interface FillStep {
  readonly at: FillPosition;
  readonly lockMs: number;
}

const START: FillPosition = { after: '', cards: 0, rows: 0, done: false };

/** Порция устаревших строк после `stop`; строк не осталось — заполнение идёт с начала. */
function clearStale(database: DatabaseSync, from: FillPosition, limit: number): FillStep {
  const startedAt = performance.now();
  database.exec('BEGIN IMMEDIATE');
  try {
    const { changes } = database
      .prepare(
        `DELETE FROM catalog_city_entries WHERE (city, ms, entry) IN
           (SELECT city, ms, entry FROM catalog_city_entries LIMIT ?)`,
      )
      .run(limit);
    const at = Number(changes) < limit ? START : from;
    fillCursor(database).save(at);
    database.exec('COMMIT');
    return { at, lockMs: performance.now() - startedAt };
  } catch (error: unknown) {
    database.exec('ROLLBACK');
    throw error;
  }
}

/** Одна порция: города читаются до транзакции, под замком только строки и место прохода. */
export function fillCityEntries(
  database: DatabaseSync,
  limit: number,
  budgetMs = LOCK_BUDGET_MS,
): FillStep {
  const cursor = fillCursor(database);
  const from = cursor.load() ?? START;
  if (from.done) return { at: from, lockMs: 0 };
  if (from.clear) return clearStale(database, from, limit);
  const clusters = database
    .prepare(
      `SELECT DISTINCT cluster_id AS id FROM vacancy_city_places
        WHERE cluster_id > ? ORDER BY cluster_id LIMIT ?`,
    )
    .all(from.after, limit) as unknown as { id: string }[];
  const cards = clusters.map(({ id }) => ({ id, openings: openingPlaces(database, id) }));
  const startedAt = performance.now();
  database.exec('BEGIN IMMEDIATE');
  try {
    let at: FillPosition = { ...from, done: cards.length === 0 };
    for (const { id, openings } of cards) {
      const rows = at.rows + writeCityEntries(database, id, openings);
      at = { after: id, cards: at.cards + 1, rows, done: false };
      if (performance.now() - startedAt >= budgetMs) break;
    }
    cursor.save(at);
    database.exec('COMMIT');
    return { at, lockMs: performance.now() - startedAt };
  } catch (error: unknown) {
    database.exec('ROLLBACK');
    throw error;
  }
}

/** Минуты суток по Москве, когда заполнение стоит: ночная копия и ночные работы. */
const QUIET_MINUTES = [
  [2 * 60 + 25, 2 * 60 + 40],
  [3 * 60 + 25, 5 * 60 + 45],
] as const;
const MOSCOW_OFFSET_MINUTES = 180;

export function inQuietTime(nowMs: number): boolean {
  const minute = (Math.floor(nowMs / 60_000) + MOSCOW_OFFSET_MINUTES) % (24 * 60);
  return QUIET_MINUTES.some(([from, to]) => minute >= from && minute < to);
}

interface Log {
  info(context: Record<string, unknown>, message: string): void;
  error(context: Record<string, unknown>, message: string): void;
}

export interface CityFillOptions {
  readonly readDisk?: typeof readDiskCapacity;
  readonly readFreelist?: (database: DatabaseSync) => number;
}

function waitingFor(database: DatabaseSync, options: CityFillOptions): () => string | undefined {
  const readDisk = options.readDisk ?? readDiskCapacity;
  const walOpen = createWalGate(WAL_STOP_MB, WAL_RESUME_MB);
  let roomNeededMb = ROOM_START_MB;
  return () => {
    if (database.isTransaction) return 'transaction';
    if (inQuietTime(Date.now())) return 'night';
    if (existsSync(BACKUP_CGROUP)) return 'backup';
    if (busyHeavyReads().length > 0) return 'heavy-read';
    const walMb = readDisk(database.location() ?? undefined)?.walSizeMb ?? 0;
    if (!walOpen(walMb) || walPressureHigh()) return 'wal';
    const room = poolRoom(database, readDisk, undefined, options.readFreelist);
    const enough = room !== undefined && room.roomMb >= roomNeededMb;
    roomNeededMb = enough ? ROOM_STOP_MB : ROOM_START_MB;
    return enough ? undefined : 'disk';
  };
}

/** Сколько страниц заняли таблица и её индекс: читаются только они сами. */
export function cityEntriesMb(database: DatabaseSync): number {
  const size = database.prepare(
    'SELECT sum(pgsize) AS bytes FROM dbstat WHERE name = ? AND aggregate = 1',
  );
  const bytes = ['catalog_city_entries', 'catalog_city_entries_by_entry']
    .map((name) => (size.get(name) as { bytes: number | null }).bytes ?? 0)
    .reduce((sum, part) => sum + part, 0);
  return Math.round((bytes / 1024 / 1024) * 10) / 10;
}

export function scheduleCityEntries(
  database: DatabaseSync,
  mode: CitySectionsMode,
  log: Log,
  options: CityFillOptions = {},
): () => void {
  if (mode.kind === 'off') return () => undefined;
  const waiting = waitingFor(database, options);
  const stopAt = mode.kind === 'fill' ? (mode.cards ?? Infinity) : Infinity;
  let timer: NodeJS.Timeout | undefined;
  let portion = MAX_PORTION;
  let steps = 0;
  let maxLockMs = 0;
  const next = (delay: number) => void (timer = setTimeout(run, delay).unref());
  const step = (): void => {
    database.exec(CITY_ENTRIES_SCHEMA);
    const { cards } = fillCursor(database).load() ?? START;
    const left = stopAt - cards;
    const { at, lockMs } =
      left > 0
        ? fillCityEntries(database, Math.min(portion, left))
        : { at: fillCursor(database).load() ?? START, lockMs: 0 };
    steps += 1;
    maxLockMs = Math.max(maxLockMs, Math.round(lockMs));
    if (lockMs > MAX_LOCK_MS) portion = Math.max(MIN_PORTION, Math.floor(portion / 2));
    const report = { ...at, portion, maxLockMs };
    if (at.done || at.cards >= stopAt) {
      log.info({ ...report, mb: cityEntriesMb(database) }, 'city-entries-stopped');
      return;
    }
    if (steps % REPORT_EVERY_STEPS === 0) log.info(report, 'city-entries-progress');
    next(PAUSE_MS);
  };
  const run = (): void => {
    if (mode.kind !== 'stop' && waiting()) return next(WAIT_MS);
    try {
      if (mode.kind !== 'stop') step();
      else if (stopCityEntries(database)) log.info({}, 'city-entries-halted');
    } catch (error: unknown) {
      const errorName = error instanceof Error ? error.name : 'UnknownError';
      log.error({ errorName, reason: String(error) }, 'city-entries-failed');
      next(WAIT_MS);
    }
  };
  next(mode.kind === 'stop' ? PAUSE_MS : FIRST_STEP_MS);
  return () => clearTimeout(timer);
}
