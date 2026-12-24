import { DatabaseSync } from 'node:sqlite';

import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';

/**
 * Полоса прерывает чтение через десять минут, и прочитанное пропадает: постраничный список
 * останавливается раньше, отдаёт прочитанное и в следующий раз идёт с того же места.
 */
export const MAX_READ_MS = 6 * 60_000;
const MAX_PAGES_PER_READ = 200;
const UNFINISHED_READS_TO_REPORT = 3;

interface Position {
  /** Страница, с которой начинать. */
  readonly page: number;
  /** Сколько чтений подряд не дошли до конца списка. */
  readonly unfinished: number;
}

interface PositionStore {
  load(sourceId: string): Position | undefined;
  save(sourceId: string, position: Position): void;
  clear(sourceId: string): void;
  close(): void;
}

function memoryStore(): PositionStore {
  const map = new Map<string, Position>();
  return {
    load: (id) => map.get(id),
    save: (id, position) => void map.set(id, position),
    clear: (id) => void map.delete(id),
    close: () => map.clear(),
  };
}

function databaseStore(databasePath: string): PositionStore {
  const database = new DatabaseSync(databasePath);
  applySqliteBusyTimeout(database);
  database.exec(`CREATE TABLE IF NOT EXISTS source_reading_position (
    source_id TEXT PRIMARY KEY,
    page INTEGER NOT NULL,
    unfinished INTEGER NOT NULL,
    saved_at TEXT NOT NULL
  )`);
  return {
    load: (id) =>
      database
        .prepare('SELECT page, unfinished FROM source_reading_position WHERE source_id = ?')
        .get(id) as Position | undefined,
    save: (id, position) =>
      void database
        .prepare('INSERT OR REPLACE INTO source_reading_position VALUES (?, ?, ?, ?)')
        .run(id, position.page, position.unfinished, new Date().toISOString()),
    clear: (id) =>
      void database.prepare('DELETE FROM source_reading_position WHERE source_id = ?').run(id),
    close: () => database.close(),
  };
}

let store: PositionStore = memoryStore();

/** Место чтения переживает перезапуск: хранится в базе. */
export function useReadingPositions(databasePath: string): void {
  store.close();
  store = databasePath === ':memory:' ? memoryStore() : databaseStore(databasePath);
}

export interface ReadingPage {
  readonly rows: readonly unknown[];
  /** Сколько записей в списке по счёту площадки. */
  readonly total?: number;
  /** Площадка сама сказала, что страница последняя. */
  readonly last?: boolean;
}

export interface ResumableRead {
  readonly sourceId: string;
  readonly pageSize: number;
  readonly readPage: (page: number) => Promise<ReadingPage>;
  readonly now?: () => number;
  /** Доля срока на список, когда дальше читаются карточки. */
  readonly maxMs?: number;
}

interface Walk {
  readonly rows: unknown[];
  readonly pages: number;
  /** Страница, на которой остановились; без неё список дочитан. */
  readonly stoppedAt?: number;
  /** Последний счётчик площадки. */
  readonly total?: number;
}

async function walk(input: ResumableRead, from: number): Promise<Walk> {
  const now = input.now ?? Date.now;
  const deadline = now() + (input.maxMs ?? MAX_READ_MS);
  const rows: unknown[] = [];
  for (let page = from; ; page += 1) {
    const pages = page - from;
    if (pages > 0 && (now() >= deadline || pages >= MAX_PAGES_PER_READ)) {
      return { rows, pages, stoppedAt: page };
    }
    let result: ReadingPage;
    try {
      result = await input.readPage(page);
    } catch (error) {
      if (pages > 0) return { rows, pages, stoppedAt: page };
      throw error;
    }
    rows.push(...result.rows);
    const covered = page * input.pageSize + result.rows.length;
    if (result.last || result.rows.length === 0 || (result.total !== undefined && covered >= result.total)) {
      return { rows, pages: pages + 1, total: result.total };
    }
  }
}

function remember(sourceId: string, before: number, read: Walk): void {
  if (read.stoppedAt === undefined) return store.clear(sourceId);
  const unfinished = before + 1;
  store.save(sourceId, { page: read.stoppedAt, unfinished });
  report(sourceId, unfinished, { pages: read.pages, position: read.stoppedAt });
}

function report(sourceId: string, unfinished: number, fields: Record<string, number>): void {
  if (unfinished < UNFINISHED_READS_TO_REPORT) return;
  console.warn(
    JSON.stringify({
      msg: 'source-read-unfinished',
      sourceId,
      reads: unfinished,
      ...fields,
    }),
  );
}

/**
 * Читает список с места прошлой остановки. Неполным считается всё, что начато не с первой
 * страницы или не дошло до конца: по такому чтению ничего не снимается.
 */
export async function readResumablePages(
  input: ResumableRead,
): Promise<{ rows: unknown[]; partial: boolean }> {
  const saved = store.load(input.sourceId);
  let from = saved?.page ?? 0;
  let read: Walk;
  try {
    read = await walk(input, from);
  } catch (error) {
    // Страница, на которой встали, не открывается и теперь: дальше — с начала.
    store.clear(input.sourceId);
    throw error;
  }
  // Список укоротился, и на сохранённом месте пусто: читаем сначала.
  if (from > 0 && read.rows.length === 0) {
    from = 0;
    read = await walk(input, from);
  }
  remember(input.sourceId, saved?.unfinished ?? 0, read);
  // Пустая страница до конца счётчика — не конец списка: по такому чтению не снимают.
  const short = read.total !== undefined && read.rows.length < read.total;
  return { rows: read.rows, partial: from > 0 || read.stoppedAt !== undefined || short };
}

/**
 * Карточки, не открытые в срок: следующее чтение их возьмёт (уже прочитанные с текстом не
 * открываются). Считает, сколько чтений подряд что-то оставалось.
 */
export function noteUnreadCards(sourceId: string, unread: number): void {
  const key = `${sourceId}#cards`;
  if (unread === 0) return store.clear(key);
  const unfinished = (store.load(key)?.unfinished ?? 0) + 1;
  store.save(key, { page: 0, unfinished });
  report(sourceId, unfinished, { unread });
}
