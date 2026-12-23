import type { DatabaseSync } from 'node:sqlite';

/**
 * B761: где остановились обходы обслуживания. Курсоры жили в памяти, и каждый
 * перезапуск (выкат, нехватка кучи) начинал круг сначала: за сутки ни разметка
 * названий, ни связь с компаниями не доходили до хвоста пула.
 */
const TABLE_SQL = `CREATE TABLE IF NOT EXISTS maintenance_cursors (
  name TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  value TEXT NOT NULL,
  updated_at_ms INTEGER NOT NULL
) STRICT`;

export interface CursorReset {
  readonly name: string;
  /** `version` — сменились правила обхода, `broken` — значение не читается. */
  readonly reason: 'version' | 'broken';
}

export interface PassCursor<T> {
  /** `undefined` — начинать с нуля. */
  load(): T | undefined;
  /** Одна запись; вызывающий кладёт её в транзакцию своей порции. */
  save(value: T): void;
}

export interface PassCursorOptions<T> {
  readonly name: string;
  readonly version: string;
  readonly accepts: (value: unknown) => value is T;
  readonly onReset?: (reset: CursorReset) => void;
}

function logReset(reset: CursorReset): void {
  console.warn('pass-cursor-reset', reset);
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function createPassCursor<T>(
  database: DatabaseSync,
  { name, version, accepts, onReset = logReset }: PassCursorOptions<T>,
): PassCursor<T> {
  database.exec(TABLE_SQL);
  const read = database.prepare('SELECT version, value FROM maintenance_cursors WHERE name = ?');
  const write = database.prepare(
    `INSERT INTO maintenance_cursors (name, version, value, updated_at_ms) VALUES (?, ?, ?, ?)
     ON CONFLICT(name) DO UPDATE SET version = excluded.version, value = excluded.value,
       updated_at_ms = excluded.updated_at_ms`,
  );
  return {
    load: () => {
      const row = read.get(name) as { version: string; value: string } | undefined;
      if (!row) return undefined;
      if (row.version !== version) {
        onReset({ name, reason: 'version' });
        return undefined;
      }
      const value = parsed(row.value);
      if (accepts(value)) return value;
      onReset({ name, reason: 'broken' });
      return undefined;
    },
    save: (value) => {
      write.run(name, version, JSON.stringify(value), Date.now());
    },
  };
}
