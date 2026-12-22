import type { DatabaseSync } from 'node:sqlite';

/**
 * B901: отметки «эту запись уже смотрели». Обходы за текстом и адресами распаковывали одни и те
 * же тексты на каждом круге. Подпись строится из длин записи и пакета текста: она меняется, когда
 * текст приходит, и читается без распаковки. `stored_at` не годится: его переписывает каждое
 * чтение источника.
 */
export const TEXT_CHECK_MARK_TABLE = `
CREATE TABLE IF NOT EXISTS vacancy_text_check_mark (
  scope TEXT NOT NULL,
  id TEXT NOT NULL,
  sig TEXT NOT NULL,
  PRIMARY KEY (scope, id)
) STRICT, WITHOUT ROWID;
`;

export type MarkScope = 'hh' | 'address';

/** `row` — псевдоним строки `vacancy_pool`. */
export const poolSigSql = (row: string): string =>
  `length(${row}.payload) || ':' || coalesce((SELECT length(t.pack) FROM vacancy_pool_text t WHERE t.id = ${row}.id), 0)`;

export function ensureTextCheckMarks(database: DatabaseSync): void {
  database.exec(TEXT_CHECK_MARK_TABLE);
}

export function prepareMarkWriter(
  database: DatabaseSync,
  scope: MarkScope,
): (id: string, sig: string) => void {
  const write = database.prepare(
    `INSERT INTO vacancy_text_check_mark (scope, id, sig) VALUES (?, ?, ?)
     ON CONFLICT(scope, id) DO UPDATE SET sig = excluded.sig`,
  );
  return (id, sig) => {
    write.run(scope, id, sig);
  };
}
