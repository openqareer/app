import type { DatabaseSync } from 'node:sqlite';

/**
 * B878: обслуживание перекладывает строки сведения в короткую таблицу и освобождает страницы файла.
 * Пока перенос идёт, а свободных страниц мало, массовая загрузка текстов ждёт: вдвоём они растили бы
 * файл. Строки `match-row-move` нет, перенос закончен, остановлен или завис — загрузка идёт.
 */
export const MATCH_MOVE_CURSOR = 'match-row-move';
const STALE_AFTER_MS = 10 * 60_000;
const ENOUGH_FREE_BYTES = 1024 ** 3;

function notDone(value: string): boolean {
  try {
    const parsed: unknown = JSON.parse(value);
    return (
      typeof parsed === 'object' && parsed !== null && 'done' in parsed && parsed.done === false
    );
  } catch {
    return false;
  }
}

function pragma(database: DatabaseSync, name: 'freelist_count' | 'page_size'): number {
  const row = database.prepare(`PRAGMA ${name}`).get() as Record<string, number> | undefined;
  return Number(row?.[name] ?? 0);
}

export function freePageBytes(database: DatabaseSync): number {
  return pragma(database, 'freelist_count') * pragma(database, 'page_size');
}

export function matchMoveHoldsFill(
  database: DatabaseSync,
  nowMs: number = Date.now(),
  freeBytes: (database: DatabaseSync) => number = freePageBytes,
): boolean {
  const known = database
    .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'maintenance_cursors'")
    .get();
  if (!known) return false;
  const row = database
    .prepare('SELECT value, updated_at_ms FROM maintenance_cursors WHERE name = ?')
    .get(MATCH_MOVE_CURSOR) as { value: string; updated_at_ms: number } | undefined;
  if (!row || nowMs - row.updated_at_ms > STALE_AFTER_MS || !notDone(row.value)) return false;
  return freeBytes(database) < ENOUGH_FREE_BYTES;
}
