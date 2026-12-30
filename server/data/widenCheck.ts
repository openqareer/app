import type { DatabaseSync } from 'node:sqlite';

interface SchemaRow {
  readonly type: 'table' | 'index' | 'trigger';
  readonly sql: string;
}

export interface CheckChange {
  readonly table: string;
  /** Список значений внутри CHECK, как он записан в схеме сейчас. */
  readonly from: string;
  readonly to: string;
}

/** B922: автоотклик уходит и через форму работодателя, не только в hh.ru и LinkedIn. */
export const PLATFORM_CHECK_WITH_SITE = {
  from: "platform IN ('hh', 'linkedin')",
  to: "platform IN ('hh', 'linkedin', 'site')",
} as const;

const NAME = /^[a-z_]+$/u;

function schemaOf(database: DatabaseSync, table: string): readonly SchemaRow[] {
  return database
    .prepare("SELECT type, sql FROM sqlite_master WHERE tbl_name = ? AND sql IS NOT NULL ORDER BY type = 'table' DESC")
    .all(table) as unknown as readonly SchemaRow[];
}

/**
 * CHECK в SQLite у готовой таблицы не меняется: таблица собирается заново с тем же содержимым,
 * индексами и триггерами. Повторный вызов ничего не делает. Прежний выпуск с новой таблицей
 * работает: ограничение только расширяется.
 */
export function widenCheck(database: DatabaseSync, { table, from, to }: CheckChange): boolean {
  if (!NAME.test(table)) throw new Error('widen_check_table_invalid');
  if (!schemaOf(database, table)[0]?.sql.includes(from)) return false;
  // Строки переезжают как есть: старая строка без кандидата не должна остановить запуск сервера.
  const { foreign_keys: isEnforced } = database.prepare('PRAGMA foreign_keys').get() as { foreign_keys: number };
  database.exec('PRAGMA foreign_keys = OFF');
  try {
    rebuild(database, { table, from, to });
  } finally {
    if (isEnforced) database.exec('PRAGMA foreign_keys = ON');
  }
  return true;
}

function rebuild(database: DatabaseSync, { table, from, to }: CheckChange): void {
  database.exec('BEGIN IMMEDIATE');
  try {
    // Пока ждали записи, таблицу мог собрать второй процесс.
    const [current, ...attached] = schemaOf(database, table);
    if (current?.sql.includes(from)) {
      // Без RENAME: при нём SQLite перечитывает чужие триггеры, а те уже не находят таблицу.
      const kept = `${table}_kept`;
      const body = current.sql.slice(current.sql.indexOf('('));
      database.exec(`CREATE TABLE ${kept} ${body}`);
      database.exec(`INSERT INTO ${kept} SELECT * FROM ${table}`);
      database.exec(`DROP TABLE ${table}`);
      database.exec(`CREATE TABLE ${table} ${body.replaceAll(from, to)}`);
      database.exec(`INSERT INTO ${table} SELECT * FROM ${kept}`);
      database.exec(`DROP TABLE ${kept}`);
      for (const { sql } of attached) database.exec(sql);
    }
    database.exec('COMMIT');
  } catch (error) {
    if (database.isTransaction) database.exec('ROLLBACK');
    throw error;
  }
}
