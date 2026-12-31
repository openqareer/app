/**
 * B978: разовое заполнение городов карточек. `OPENQAREER_CITY_SECTIONS`: `off` (по умолчанию)
 * ничего, `fill:<карточек>` заполняет столько и встаёт с замером места, `fill` — до конца,
 * `on` — до конца, и разделы читают таблицу. `stop` перестаёт вести таблицу, строки остаются;
 * `drop` — то же, затем строки уходят порциями и таблица удаляется.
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
  applyCityChange,
  cityChangeOf,
  cityEntriesTableExists,
  fillCursor,
  stopCityEntries,
  type CityChange,
  type FillPosition,
} from './cityEntriesTable';

export type CitySectionsMode =
  | { readonly kind: 'off' | 'on' | 'stop' | 'drop' }
  | { readonly kind: 'fill'; readonly cards?: number };

export function citySectionsMode(value: string | undefined): CitySectionsMode {
  const plain = (['on', 'fill', 'stop', 'drop'] as const).find((kind) => kind === value);
  if (plain) return { kind: plain };
  const cards = Number(/^fill:([1-9]\d{0,8})$/u.exec(value ?? '')?.[1]);
  return cards ? { kind: 'fill', cards } : { kind: 'off' };
}

const FIRST_PORTION = 200;
const MAX_PORTION = 1_000;
const MIN_PORTION = 25;
/** Чтение до транзакции замка не держит, но держит цикл обслуживания. */
const READ_BUDGET_MS = 100;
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
  readonly readMs: number;
  readonly lockMs: number;
  /** Сколько карточек (при очистке — строк) порция успела записать. */
  readonly written: number;
}

export interface StepBudget {
  readonly readMs?: number;
  readonly lockMs?: number;
}

const START: FillPosition = { after: '', cards: 0, rows: 0, done: false };

/** Одна короткая транзакция: `write` пишет, пока не выйдет время, и возвращает новое место. */
function underLock(database: DatabaseSync, write: (spent: () => number) => FillPosition) {
  const startedAt = performance.now();
  const spent = () => performance.now() - startedAt;
  database.exec('BEGIN IMMEDIATE');
  try {
    const at = write(spent);
    fillCursor(database).save(at);
    database.exec('COMMIT');
    return { at, lockMs: spent() };
  } catch (error: unknown) {
    database.exec('ROLLBACK');
    throw error;
  }
}

/** Порция прежних строк после `stop` или при `drop`; строк не осталось — место прохода с начала. */
export function clearCityEntries(
  database: DatabaseSync,
  limit: number,
  { lockMs: lockBudgetMs = LOCK_BUDGET_MS }: StepBudget = {},
): FillStep {
  const startedAt = performance.now();
  const rows = database
    .prepare('SELECT city, ms, entry FROM catalog_city_entries LIMIT ?')
    .all(limit) as unknown as { city: string; ms: number; entry: string }[];
  const readMs = performance.now() - startedAt;
  const remove = database.prepare(
    'DELETE FROM catalog_city_entries WHERE city = ? AND ms = ? AND entry = ?',
  );
  let written = 0;
  const step = underLock(database, (spent) => {
    for (const { city, ms, entry } of rows) {
      remove.run(city, ms, entry);
      written += 1;
      if (spent() >= lockBudgetMs) break;
    }
    return rows.length === 0 ? START : { ...START, clear: true };
  });
  return { ...step, readMs, written };
}

/**
 * Одна порция. Карточки и их города читаются до транзакции, пока не выйдет время чтения; под замком
 * только записи и место прохода.
 */
export function fillCityEntries(
  database: DatabaseSync,
  limit: number,
  { readMs: readBudgetMs = READ_BUDGET_MS, lockMs: lockBudgetMs = LOCK_BUDGET_MS }: StepBudget = {},
): FillStep {
  const from = fillCursor(database).load() ?? START;
  if (from.done) return { at: from, readMs: 0, lockMs: 0, written: 0 };
  if (from.clear) return clearCityEntries(database, limit, { lockMs: lockBudgetMs });
  const startedAt = performance.now();
  const clusters = database
    .prepare(
      `SELECT DISTINCT cluster_id AS id FROM vacancy_city_places
        WHERE cluster_id > ? ORDER BY cluster_id LIMIT ?`,
    )
    .all(from.after, limit) as unknown as { id: string }[];
  const cards: { readonly id: string; readonly change: CityChange | undefined }[] = [];
  for (const { id } of clusters) {
    cards.push({ id, change: cityChangeOf(database, id) });
    if (performance.now() - startedAt >= readBudgetMs) break;
  }
  const readMs = performance.now() - startedAt;
  const step = underLock(database, (spent) => {
    let at: FillPosition = { ...from, done: cards.length === 0 };
    for (const { id, change } of cards) {
      const rows = at.rows + (change ? applyCityChange(database, change) : 0);
      at = { after: id, cards: at.cards + 1, rows, done: false };
      if (spent() >= lockBudgetMs) break;
    }
    return at;
  });
  return { ...step, readMs, written: step.at.cards - from.cards };
}

/** Следующая порция — вдвое больше записанного: лишнее не читается заново на каждом шаге. */
export function nextPortion(written: number): number {
  return Math.min(MAX_PORTION, Math.max(MIN_PORTION, written * 2));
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

function waitingFor(
  database: DatabaseSync,
  options: CityFillOptions,
  needsRoom: boolean,
): () => string | undefined {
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
    if (!needsRoom) return undefined;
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

/** Заполнение: порция за порцией, пока карточки не кончатся или не наберётся заданное число. */
function fillSteps(database: DatabaseSync, mode: CitySectionsMode, log: Log): () => boolean {
  const stopAt = mode.kind === 'fill' ? (mode.cards ?? Infinity) : Infinity;
  let portion = FIRST_PORTION;
  let steps = 0;
  let maxReadMs = 0;
  let maxLockMs = 0;
  return () => {
    database.exec(CITY_ENTRIES_SCHEMA);
    let at = fillCursor(database).load() ?? START;
    if (!at.done && at.cards < stopAt) {
      const step = fillCityEntries(database, Math.min(portion, stopAt - at.cards));
      at = step.at;
      portion = nextPortion(step.written);
      maxReadMs = Math.max(maxReadMs, Math.round(step.readMs));
      maxLockMs = Math.max(maxLockMs, Math.round(step.lockMs));
    }
    steps += 1;
    const report = { ...at, portion, maxReadMs, maxLockMs };
    if (at.done || at.cards >= stopAt) {
      // Место считается только у пробы: на полной таблице это чтение сотен мегабайт в этом же цикле.
      const size = Number.isFinite(stopAt) ? { mb: cityEntriesMb(database) } : {};
      log.info({ ...report, ...size }, 'city-entries-stopped');
      return true;
    }
    if (steps % REPORT_EVERY_STEPS === 0) log.info(report, 'city-entries-progress');
    return false;
  };
}

/** `drop` после остановки: строки порциями, затем сама таблица. */
function dropSteps(database: DatabaseSync, log: Log): () => boolean {
  let portion = FIRST_PORTION;
  let removed = 0;
  return () => {
    if (!cityEntriesTableExists(database)) return true;
    const { written } = clearCityEntries(database, portion);
    removed += written;
    portion = nextPortion(written);
    if (written > 0) return false;
    database.exec('DROP TABLE catalog_city_entries');
    log.info({ removed }, 'city-entries-dropped');
    return true;
  };
}

export function scheduleCityEntries(
  database: DatabaseSync,
  mode: CitySectionsMode,
  log: Log,
  options: CityFillOptions = {},
): () => void {
  if (mode.kind === 'off') return () => undefined;
  const halts = mode.kind === 'stop' || mode.kind === 'drop';
  const waiting = waitingFor(database, options, mode.kind !== 'drop');
  const step = mode.kind === 'drop' ? dropSteps(database, log) : fillSteps(database, mode, log);
  let timer: NodeJS.Timeout | undefined;
  const after = (delay: number, work: () => void): void => {
    timer = setTimeout(() => {
      try {
        work();
      } catch (error: unknown) {
        const errorName = error instanceof Error ? error.name : 'UnknownError';
        log.error({ errorName, reason: String(error) }, 'city-entries-failed');
        after(WAIT_MS, work);
      }
    }, delay).unref();
  };
  const run = (): void => {
    if (waiting()) after(WAIT_MS, run);
    else if (!step()) after(PAUSE_MS, run);
  };
  const halt = (): void => {
    if (stopCityEntries(database)) log.info({}, 'city-entries-halted');
    // Сайт перезапускается не в ту же секунду и до этого ещё может читать таблицу.
    if (mode.kind === 'drop') after(FIRST_STEP_MS, run);
  };
  after(halts ? PAUSE_MS : FIRST_STEP_MS, halts ? halt : run);
  return () => clearTimeout(timer);
}
