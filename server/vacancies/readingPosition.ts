import { DatabaseSync } from 'node:sqlite';

import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';

/**
 * Полоса прерывает чтение через десять минут, и прочитанное пропадает: постраничный список
 * останавливается раньше, отдаёт прочитанное и в следующий раз идёт с того же места.
 */
export const MAX_READ_MS = 6 * 60_000;
const MAX_PAGES_PER_READ = 200;
const UNFINISHED_READS_TO_REPORT = 3;
/** Пишется из главного потока: ждать занятую базу дольше — значит остановить весь цикл. */
const POSITION_BUSY_TIMEOUT_MS = 100;

interface Position {
  /** Страница, с которой начинать. */
  readonly page: number;
  /** Сколько чтений подряд не дошли до конца списка. */
  readonly unfinished: number;
  /** Когда записано; без него — сейчас. */
  readonly savedAt?: string;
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

/** База открывается при первом обращении: занятая при старте не роняет службу. */
function databaseStore(databasePath: string): PositionStore {
  let database: DatabaseSync | undefined;
  const open = (): DatabaseSync => {
    if (database) return database;
    const opened = new DatabaseSync(databasePath);
    try {
      applySqliteBusyTimeout(opened, POSITION_BUSY_TIMEOUT_MS);
      opened.exec(`CREATE TABLE IF NOT EXISTS source_reading_position (
        source_id TEXT PRIMARY KEY,
        page INTEGER NOT NULL,
        unfinished INTEGER NOT NULL,
        saved_at TEXT NOT NULL
      )`);
    } catch (error) {
      opened.close();
      throw error;
    }
    database = opened;
    return opened;
  };
  return {
    load: (id) =>
      open()
        .prepare(
          'SELECT page, unfinished, saved_at AS savedAt FROM source_reading_position WHERE source_id = ?',
        )
        .get(id) as Position | undefined,
    save: (id, position) =>
      void open()
        .prepare('INSERT OR REPLACE INTO source_reading_position VALUES (?, ?, ?, ?)')
        .run(id, position.page, position.unfinished, position.savedAt ?? new Date().toISOString()),
    clear: (id) =>
      void open().prepare('DELETE FROM source_reading_position WHERE source_id = ?').run(id),
    close: () => database?.close(),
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
  /** Чем записи различаются: о полноте судят по разным записям, а не по числу строк. */
  readonly idOf: (row: unknown) => unknown;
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
    if (
      result.last ||
      result.rows.length === 0 ||
      (result.total !== undefined && covered >= result.total)
    ) {
      return { rows, pages: pages + 1, total: result.total };
    }
  }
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

/** Сбой хранилища места не роняет чтение: улов отдаётся как неполный. */
function guarded<T>(sourceId: string, action: () => T): { ok: true; value: T } | { ok: false } {
  try {
    return { ok: true, value: action() };
  } catch (error) {
    console.warn(
      JSON.stringify({
        msg: 'source-read-position-failed',
        sourceId,
        error: error instanceof Error ? error.message : String(error),
      }),
    );
    return { ok: false };
  }
}

/** Без сохранённого места и без остановки писать нечего: лишняя запись ждала бы базу. */
function remember(sourceId: string, saved: Position | undefined, read: Walk): boolean {
  if (read.stoppedAt === undefined) {
    return !saved || guarded(sourceId, () => store.clear(sourceId)).ok;
  }
  const position = { page: read.stoppedAt, unfinished: (saved?.unfinished ?? 0) + 1 };
  if (!guarded(sourceId, () => store.save(sourceId, position)).ok) return false;
  report(sourceId, position.unfinished, { pages: read.pages, position: position.page });
  return true;
}

/**
 * Читает список с места прошлой остановки. Неполным считается всё, что начато не с первой
 * страницы или не дошло до конца: по такому чтению ничего не снимается.
 */
export async function readResumablePages(
  input: ResumableRead,
): Promise<{ rows: unknown[]; partial: boolean }> {
  const loaded = guarded(input.sourceId, () => store.load(input.sourceId));
  const saved = loaded.ok ? loaded.value : undefined;
  let from = saved?.page ?? 0;
  let read: Walk;
  try {
    read = await walk(input, from);
  } catch (error) {
    // Страница, на которой встали, не открывается и теперь: дальше — с начала.
    if (saved) guarded(input.sourceId, () => store.clear(input.sourceId));
    throw error;
  }
  // Список укоротился, и на сохранённом месте пусто: читаем сначала.
  if (from > 0 && read.rows.length === 0) {
    from = 0;
    read = await walk(input, from);
  }
  // Не прочитали место — не пишем новое: следующее чтение начнёт со старого.
  const kept = loaded.ok && remember(input.sourceId, saved, read);
  // Список сдвинулся между страницами или страница пуста — по такому чтению не снимают.
  const short = read.total !== undefined && new Set(read.rows.map(input.idOf)).size < read.total;
  return {
    rows: read.rows,
    partial: !kept || from > 0 || read.stoppedAt !== undefined || short,
  };
}

/**
 * Карточки, не открытые в срок: следующее чтение их возьмёт (уже прочитанные с текстом не
 * открываются). Считает, сколько чтений подряд что-то оставалось; `false` — счёт не записан.
 */
export function noteUnreadCards(sourceId: string, unread: number): boolean {
  const key = `${sourceId}#cards`;
  const loaded = guarded(sourceId, () => store.load(key));
  if (!loaded.ok) return false;
  if (unread === 0) return !loaded.value || guarded(sourceId, () => store.clear(key)).ok;
  const unfinished = (loaded.value?.unfinished ?? 0) + 1;
  if (!guarded(sourceId, () => store.save(key, { page: 0, unfinished })).ok) return false;
  report(sourceId, unfinished, { unread });
  return true;
}

/** Проход всей ленты за сутки: где встали (`0` — дочитана) и какой это был по счёту. */
export interface DailyPassPosition {
  readonly page: number;
  readonly tries: number;
  readonly savedAtMs: number;
}

const passKey = (sourceId: string): string => `${sourceId}#pass`;

export function loadDailyPass(sourceId: string): DailyPassPosition | undefined {
  const loaded = guarded(sourceId, () => store.load(passKey(sourceId)));
  if (!loaded.ok || !loaded.value) return undefined;
  const { page, unfinished, savedAt } = loaded.value;
  return { page, tries: unfinished, savedAtMs: Date.parse(savedAt ?? '') };
}

export function saveDailyPass(sourceId: string, pass: DailyPassPosition): void {
  const savedAt = new Date(pass.savedAtMs).toISOString();
  guarded(sourceId, () =>
    store.save(passKey(sourceId), { page: pass.page, unfinished: pass.tries, savedAt }),
  );
}

/** B911: счёт за сутки; `undefined` — хранилище не ответило. */
export function loadDailyCount(name: string, day: number): number | undefined {
  const key = `${name}#new-cards`;
  const loaded = guarded(key, () => store.load(key));
  if (!loaded.ok) return undefined;
  return loaded.value?.page === day ? loaded.value.unfinished : 0;
}

export function saveDailyCount(name: string, day: number, count: number): boolean {
  const key = `${name}#new-cards`;
  return guarded(key, () => store.save(key, { page: day, unfinished: count })).ok;
}
