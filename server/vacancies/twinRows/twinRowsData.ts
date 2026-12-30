/** B973: строка вакансии во всех таблицах пула: снять копию, удалить, вернуть. */
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { tableExists } from '../clusterSplit';
import { restoreRows, ROWID, type Row } from '../clusterSplitJournal';
import { dropTextCheckMarks } from '../textCheckMarks';

/**
 * Порядок возврата: запись раньше индекса, вход сведения раньше строки подбора — его триггер её
 * стирает, а индекс сам заводит факты подбора, поэтому перед вставкой строка таблицы снимается.
 */
const ROW_TABLES: readonly { readonly table: string; readonly column: string; rowid?: true }[] = [
  { table: 'vacancy_pool', column: 'id', rowid: true },
  { table: 'vacancy_pool_text', column: 'id', rowid: true },
  { table: 'vacancy_company', column: 'vacancy_id' },
  { table: 'vacancy_pool_index', column: 'id', rowid: true },
  { table: 'vacancy_cluster_input', column: 'id' },
  { table: 'vacancy_match_facts', column: 'id' },
  { table: 'vacancy_match_row', column: 'id' },
  { table: 'vacancy_semantic', column: 'id' },
  { table: 'vacancy_pool_relisted', column: 'id' },
  { table: 'vacancy_text_need', column: 'id' },
  { table: 'vacancy_text_absent', column: 'id' },
  { table: 'vacancy_city_members', column: 'record_id' },
];
const TEXT_TABLE = 'vacancy_pool_text';

/** JSON не хранит двоичное: пакет текста и строка подбора пишутся в base64. */
type Stored = SQLInputValue | { readonly b64: string };
type StoredRow = Readonly<Record<string, Stored>>;

export interface VacancyCopy {
  readonly id: string;
  /** Строка, которая осталась за эту вакансию. */
  readonly keeper: string;
  readonly tables: Readonly<Record<string, readonly StoredRow[]>>;
  /** Описание дословно как у оставшейся строки: хранится только отпечаток. */
  readonly sameTextHash?: string;
}

const encode = (value: SQLInputValue): Stored =>
  value instanceof Uint8Array ? { b64: Buffer.from(value).toString('base64') } : value;
const decode = (value: Stored): SQLInputValue =>
  value !== null && typeof value === 'object' && 'b64' in value
    ? Buffer.from(value.b64, 'base64')
    : (value as SQLInputValue);
const mapRow = <From, To>(row: Readonly<Record<string, From>>, change: (value: From) => To) =>
  Object.fromEntries(Object.entries(row).map(([name, value]) => [name, change(value)]));

const hashOf = (pack: Uint8Array): string => createHash('sha256').update(pack).digest('hex');

function rowTables(db: DatabaseSync) {
  return ROW_TABLES.filter(({ table }) => tableExists(db, table)).map((entry) => ({
    ...entry,
    read: db.prepare(
      `SELECT ${entry.rowid ? `rowid AS ${ROWID}, ` : ''}* FROM ${entry.table} WHERE ${entry.column} = ?`,
    ),
    drop: db.prepare(`DELETE FROM ${entry.table} WHERE ${entry.column} = ?`),
  }));
}

function textReader(db: DatabaseSync) {
  const packOf = db.prepare('SELECT pack FROM vacancy_pool_text WHERE id = ?');
  return (id: string) => (packOf.get(id) as { pack: Uint8Array } | undefined)?.pack;
}

/** Прежний rowid занят другой строкой: своя получает новый. */
function freeRowid(db: DatabaseSync, table: string, row: Row): Row {
  const taken =
    row[ROWID] !== undefined &&
    db.prepare(`SELECT 1 FROM ${table} WHERE rowid = ?`).get(row[ROWID]);
  return taken ? Object.fromEntries(Object.entries(row).filter(([name]) => name !== ROWID)) : row;
}

export function vacancyRows(db: DatabaseSync) {
  const tables = rowTables(db);
  const textOf = textReader(db);
  const marks = dropTextCheckMarks(db);
  return {
    copy(id: string, keeper: string): VacancyCopy {
      const own = textOf(id);
      const kept = own && textOf(keeper);
      const same = own && kept && Buffer.compare(own, kept) === 0;
      const rows = Object.fromEntries(
        tables
          .filter(({ table }) => !(same && table === TEXT_TABLE))
          .map(
            ({ table, read }) =>
              [table, (read.all(id) as Row[]).map((row) => mapRow(row, encode))] as const,
          )
          .filter(([, list]) => list.length > 0),
      );
      return { id, keeper, tables: rows, ...(same ? { sameTextHash: hashOf(own) } : {}) };
    },
    remove(id: string): void {
      for (const { drop } of [...tables].reverse()) drop.run(id);
      for (const mark of marks) mark.run(id);
    },
  };
}

/**
 * `already` — вакансия уже вернулась сама, её строка свежее копии. `closed` — оставшуюся с тех пор
 * закрыли или удалили: старая копия открыла бы закрытую вакансию.
 */
export type RowReturn = 'returned' | 'already' | 'closed';

export function vacancyRestore(db: DatabaseSync): (saved: VacancyCopy) => RowReturn {
  const tables = rowTables(db);
  const textOf = textReader(db);
  const exists = db.prepare(
    `SELECT EXISTS (SELECT 1 FROM vacancy_pool WHERE id = ?1)
         OR EXISTS (SELECT 1 FROM vacancy_pool_index WHERE id = ?1) AS yes`,
  );
  const open = db.prepare('SELECT 1 FROM vacancy_pool WHERE id = ? AND expired_at IS NULL');
  const askText = db.prepare(
    `INSERT OR IGNORE INTO vacancy_text_need (id, source_id, published_ms)
       SELECT id, source_id, coalesce(published_ms, 0) FROM vacancy_pool_index WHERE id = ?`,
  );
  const putText = db.prepare('INSERT INTO vacancy_pool_text (id, pack) VALUES (?, ?)');
  return (saved) => {
    if ((exists.get(saved.id) as { yes: number }).yes) return 'already';
    if (!open.get(saved.keeper)) return 'closed';
    for (const { table, drop } of tables) {
      const rows = saved.tables[table] ?? [];
      if (rows.length === 0) continue;
      drop.run(saved.id);
      restoreRows(
        db,
        table,
        rows.map((row) => freeRowid(db, table, mapRow(row, decode))),
      );
    }
    if (saved.sameTextHash) {
      const pack = textOf(saved.keeper);
      if (pack && hashOf(pack) === saved.sameTextHash) putText.run(saved.id, pack);
      else askText.run(saved.id);
    }
    return 'returned';
  };
}

export type VacancyRows = ReturnType<typeof vacancyRows>;
