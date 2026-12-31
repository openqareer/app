/**
 * B878: перевод старых строк двух служебных хранилищ в сжатый вид (`on`) и обратно (`back`).
 * Порция читается и сжимается до замка; под замком строки сверяются с прочитанными, уходят на
 * отрицательный rowid и по возрастанию возвращаются на прежний уже с новым значением — это
 * удаление и вставка силами SQLite: остальные столбцы не проходят через JS, а страницы сливаются
 * (правка на месте оставила бы их полупустыми, как в `poolCompact`).
 */
import type { DatabaseSync } from 'node:sqlite';
import { tableExists } from '../data/exportTableReader';
import { writeBriefly } from '../data/sqliteBriefLock';
import { createPassCursor } from '../maintenance/passCursor';
import { densePages } from '../vacancies/poolCompact';
import {
  isPackedEvidence,
  isPackedJournal,
  MAX_PACKED_ROW_BYTES,
  packEvidence,
  packJournalState,
  readEvidence,
  readJournalState,
  type JournalState,
  type StorePackMode,
} from './packedFields';

type Values = readonly (string | null)[];

interface PackedTable {
  readonly name: string;
  readonly columns: readonly string[];
  /** Остальные столбцы строки с заголовками, байт в среднем: для счёта страниц. */
  readonly restBytes: number;
  isPacked(values: Values): boolean;
  pack(values: Values): Values;
  unpack(values: Values): Values;
}

const JOURNAL_COLUMNS = [
  'old_cluster_json',
  'old_representative',
  'old_keys_json',
  'old_catalog_json',
] as const;
const toState = (values: Values): JournalState =>
  Object.fromEntries(
    JOURNAL_COLUMNS.map((column, index) => [column, values[index]]),
  ) as unknown as JournalState;
const fromState = (state: JournalState): Values => JOURNAL_COLUMNS.map((column) => state[column]);

const TABLES: readonly PackedTable[] = [
  {
    name: 'freehire_company_source_candidates',
    columns: ['evidence'],
    restBytes: 60,
    isPacked: ([evidence]) => isPackedEvidence(evidence!),
    pack: ([evidence]) => [packEvidence(evidence!)],
    unpack: ([evidence]) => [readEvidence(evidence!)],
  },
  {
    name: 'cluster_split_journal',
    columns: JOURNAL_COLUMNS,
    restBytes: 500,
    isPacked: (values) => isPackedJournal(toState(values)),
    pack: (values) => fromState(packJournalState(toState(values))),
    unpack: (values) => fromState(readJournalState(toState(values))),
  },
];

/** Прочитано за порцию: сжатие идёт до замка, но держит цикл событий. */
const PORTION_BYTES = 512 * 1024;
/** Обратно строки растут в четыре-шесть раз. */
const BACK_PORTION_BYTES = 96 * 1024;

export interface StorePackTally {
  readonly rows: number;
  /** Переведено, а в `dry` — сколько было бы. */
  readonly converted: number;
  readonly already: number;
  /** Не читается как карточка или короче не стала. */
  readonly kept: number;
  /** Распакованное не совпало с исходным: строка оставлена как есть. */
  readonly mismatched: number;
  /** Изменилась между чтением и записью: оставлена как есть. */
  readonly changed: number;
  readonly large: number;
  readonly largeBytes: number;
  readonly bytesBefore: number;
  readonly bytesAfter: number;
  /** Страницы таблицы, уложенной вплотную: все строки, вместе с непереведёнными. */
  readonly pagesBefore: number;
  readonly pagesAfter: number;
}

const EMPTY: StorePackTally = {
  rows: 0,
  converted: 0,
  already: 0,
  kept: 0,
  mismatched: 0,
  changed: 0,
  large: 0,
  largeBytes: 0,
  bytesBefore: 0,
  bytesAfter: 0,
  pagesBefore: 0,
  pagesAfter: 0,
};

const added = (left: StorePackTally, right: Partial<StorePackTally>): StorePackTally =>
  Object.fromEntries(
    Object.entries(left).map(([key, value]) => [
      key,
      value + (right[key as keyof StorePackTally] ?? 0),
    ]),
  ) as unknown as StorePackTally;

export interface StorePackState {
  readonly table: number;
  readonly after: number;
  /** `back` сначала только считает, сколько места займёт. */
  readonly measuring: boolean;
  /** На сколько страниц вырастут таблицы, по счёту `back`. */
  readonly needPages: number;
  readonly done: boolean;
  readonly tallies: readonly StorePackTally[];
}

const startOf = (measuring: boolean): StorePackState => ({
  table: 0,
  after: 0,
  measuring,
  needPages: 0,
  done: false,
  tallies: TABLES.map(() => EMPTY),
});

function isState(value: unknown): value is StorePackState {
  const state = value as StorePackState | null;
  return (
    typeof state?.table === 'number' &&
    typeof state.after === 'number' &&
    typeof state.measuring === 'boolean' &&
    typeof state.needPages === 'number' &&
    typeof state.done === 'boolean' &&
    Array.isArray(state.tallies) &&
    state.tallies.length === TABLES.length
  );
}

export type StorePackActive = Exclude<StorePackMode, 'off'>;
const cursorName = (mode: StorePackActive): string => `store-pack-${mode}`;
const MODES: readonly StorePackActive[] = ['dry', 'on', 'back'];

function forget(database: DatabaseSync, names: readonly string[], onlyDone: boolean): void {
  if (!tableExists(database, 'maintenance_cursors')) return;
  const where = `name IN (${names.map(() => '?').join(', ')})${
    onlyDone ? " AND json_extract(value, '$.done')" : ''
  }`;
  if (!database.prepare(`SELECT 1 FROM maintenance_cursors WHERE ${where}`).get(...names)) return;
  database.prepare(`DELETE FROM maintenance_cursors WHERE ${where}`).run(...names);
}

/** Запуск с `off`: законченный проход забывается, следующий начнётся сначала; прерванный продолжится. */
export const forgetFinishedStorePack = (database: DatabaseSync): void =>
  forget(database, MODES.map(cursorName), true);

export class StorePackRowidError extends Error {
  constructor(table: string) {
    super(`store-pack: ${table} has a rowid that is not positive`);
    this.name = 'StorePackRowidError';
  }
}

interface Row {
  readonly row: number;
  readonly raw: readonly (Uint8Array | null)[];
}
interface Converted extends Row {
  readonly values: Values;
}

const sameBytes = (left: Row['raw'], right: Row['raw']): boolean =>
  left.every((value, index) => {
    const other = right[index]!;
    return value === null || other === null ? value === other : Buffer.compare(value, other) === 0;
  });
const sizeOf = (raw: Row['raw']): number =>
  raw.reduce((total, value) => total + (value?.byteLength ?? 0), 0);
const encoded = (values: Values): Row['raw'] =>
  values.map((value) => (value === null ? null : Buffer.from(value, 'utf8')));

/** Новое значение строки; `undefined` с причиной — строка остаётся как есть. */
function convert(
  table: PackedTable,
  { row, raw }: Row,
  toPacked: boolean,
): Converted | 'already' | 'kept' | 'mismatched' {
  const stored = raw.map((value) => (value === null ? null : Buffer.from(value).toString('utf8')));
  // Байты, которые не читаются как UTF-8, вернулись бы другими.
  if (!sameBytes(encoded(stored), raw)) return 'mismatched';
  if (table.isPacked(stored) === toPacked) return 'already';
  try {
    if (!toPacked) return { row, raw, values: table.unpack(stored) };
    const values = table.pack(stored);
    if (values.every((value, index) => value === stored[index])) return 'kept';
    return sameBytes(encoded(table.unpack(values)), raw) ? { row, raw, values } : 'mismatched';
  } catch {
    return 'mismatched';
  }
}

function prepareTable(database: DatabaseSync, table: PackedTable) {
  const { name, columns } = table;
  const size = columns.map((column) => `coalesce(octet_length(${column}), 0)`).join(' + ');
  const window = database.prepare(
    `SELECT rowid AS "row", ${size} AS bytes FROM ${name} WHERE rowid > ? ORDER BY rowid LIMIT ?`,
  );
  const content = database.prepare(
    `SELECT ${columns.map((column, index) => `CAST(${column} AS BLOB) AS c${index}`).join(', ')}
       FROM ${name} WHERE rowid = ?`,
  );
  const foreign = database.prepare(`SELECT 1 FROM ${name} WHERE rowid <= 0 LIMIT 1`);
  const away = database.prepare(
    `UPDATE ${name} SET rowid = -rowid, ${columns.map((column) => `${column} = ''`).join(', ')}
      WHERE rowid = ?`,
  );
  const home = database.prepare(
    `UPDATE ${name} SET rowid = -rowid, ${columns.map((column) => `${column} = ?`).join(', ')}
      WHERE rowid = ?`,
  );
  const read = (row: number): Row['raw'] | undefined => {
    const found = content.get(row) as Record<string, Uint8Array | null> | undefined;
    return found && columns.map((_, index) => found[`c${index}`]!);
  };
  /** Под замком; возвращает строки, которые успели измениться. */
  const replace = (rows: readonly Converted[]): readonly Converted[] => {
    if (foreign.get()) throw new StorePackRowidError(name);
    const same = (item: Converted): boolean => {
      const now = read(item.row);
      return now !== undefined && sameBytes(now, item.raw);
    };
    const ready = rows.filter(same);
    const moved = new Set(ready);
    for (const { row } of ready) away.run(row);
    for (const { row, values } of ready) home.run(...values, -row);
    return rows.filter((item) => !moved.has(item));
  };
  return {
    table,
    window: (after: number, limit: number) =>
      window.all(after, limit) as unknown as { row: number; bytes: number }[],
    read,
    replace,
  };
}
type Prepared = ReturnType<typeof prepareTable>;

interface Portion {
  readonly last: number;
  readonly ended: boolean;
  readonly converted: readonly Converted[];
  readonly tally: StorePackTally;
}

function readPortion(
  { table, window, read }: Prepared,
  after: number,
  limit: number,
  toPacked: boolean,
  pageSize: number,
): Portion {
  const rows = window(after, limit);
  const budget = toPacked ? PORTION_BYTES : BACK_PORTION_BYTES;
  const converted: Converted[] = [];
  const before: number[] = [];
  const afterSizes: number[] = [];
  let tally = EMPTY;
  let taken = 0;
  let last = after;
  for (const { row, bytes } of rows) {
    const large = bytes > MAX_PACKED_ROW_BYTES;
    if (!large && taken > 0 && taken + bytes > budget) break;
    last = row;
    before.push(bytes + table.restBytes);
    const raw = large ? undefined : read(row);
    const outcome = raw ? convert(table, { row, raw }, toPacked) : undefined;
    let size = bytes;
    if (large) tally = added(tally, { large: 1, largeBytes: bytes });
    else taken += bytes;
    if (typeof outcome === 'string') tally = added(tally, { [outcome]: 1 });
    else if (outcome) {
      size = sizeOf(encoded(outcome.values));
      converted.push(outcome);
      tally = added(tally, { converted: 1, bytesBefore: bytes, bytesAfter: size });
    }
    afterSizes.push(size + table.restBytes);
  }
  return {
    last,
    ended: rows.length < limit && last === (rows.at(-1)?.row ?? after),
    converted,
    tally: added(tally, {
      rows: before.length,
      pagesBefore: densePages(before, pageSize),
      pagesAfter: densePages(afterSizes, pageSize),
    }),
  };
}

export interface StorePackStep {
  readonly state: StorePackState;
  readonly lockMs: number;
}

export interface StorePack {
  state(): StorePackState;
  /** На сколько мегабайт вырастут таблицы, по счёту `back`. */
  needMb(): number;
  step(limit: number): StorePackStep;
}

export const storePackTables = TABLES.map(({ name }) => name);

/** Состояние после порции; таблицы нет — сразу следующая. */
function advanced(state: StorePackState, portion: Portion | undefined): StorePackState {
  const tallies = portion
    ? state.tallies.map((tally, index) =>
        index === state.table ? added(tally, portion.tally) : tally,
      )
    : state.tallies;
  if (portion && !portion.ended) return { ...state, tallies, after: portion.last };
  const next = { ...state, tallies, after: 0, table: state.table + 1 };
  if (next.table < TABLES.length) return next;
  // Счёт закончен: `back` начинает сначала уже с записью.
  return state.measuring
    ? {
        ...startOf(false),
        needPages: tallies.reduce(
          (total, { pagesBefore, pagesAfter }) => total + pagesAfter - pagesBefore,
          0,
        ),
      }
    : { ...next, table: TABLES.length - 1, done: true };
}

export function createStorePack(database: DatabaseSync, mode: StorePackActive): StorePack {
  // Проход в другую сторону отменяет прежний: повторный начнётся сначала.
  if (mode === 'on') forget(database, [cursorName('back')], false);
  if (mode === 'back') forget(database, [cursorName('on')], false);
  const cursor = createPassCursor(database, {
    name: cursorName(mode),
    version: '1',
    accepts: isState,
  });
  const { page_size: pageSize } = database.prepare('PRAGMA page_size').get() as {
    page_size: number;
  };
  const prepared = new Map<number, Prepared>();
  const tableAt = (index: number): Prepared | undefined => {
    const table = TABLES[index]!;
    if (!prepared.has(index) && tableExists(database, table.name))
      prepared.set(index, prepareTable(database, table));
    return prepared.get(index);
  };
  const current = (): StorePackState => cursor.load() ?? startOf(mode === 'back');
  return {
    state: current,
    needMb: () => Math.ceil((current().needPages * pageSize) / (1024 * 1024)),
    step(limit) {
      const state = current();
      if (state.done) return { state, lockMs: 0 };
      const table = tableAt(state.table);
      const portion = table && readPortion(table, state.after, limit, mode !== 'back', pageSize);
      const moves = table && portion && mode !== 'dry' && !state.measuring && portion.converted;
      let startedAt = 0;
      const next = writeBriefly(database, () => {
        startedAt = performance.now();
        const changed = moves ? table.replace(moves) : [];
        const saved = advanced(
          state,
          portion && { ...portion, tally: withoutChanged(portion.tally, changed) },
        );
        cursor.save(saved);
        return saved;
      });
      return { state: next, lockMs: performance.now() - startedAt };
    },
  };
}

function withoutChanged(tally: StorePackTally, changed: readonly Converted[]): StorePackTally {
  return added(tally, {
    changed: changed.length,
    converted: -changed.length,
    bytesBefore: -changed.reduce((total, { raw }) => total + sizeOf(raw), 0),
    bytesAfter: -changed.reduce((total, { values }) => total + sizeOf(encoded(values)), 0),
  });
}
