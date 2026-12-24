/**
 * B934: буфер прочитанного между сбором и приёмом — свой файл `collector.db` рядом
 * с основной базой, в резервную копию не входит. Любой отказ буфера не
 * останавливает сбор: `openCollectorBuffer` и `append` отдают `undefined`, и
 * вызывающий пишет напрямую.
 */
import { randomUUID } from 'node:crypto';
import { existsSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { zstdCompressSync, zstdDecompressSync } from 'node:zlib';
import { applySqliteBusyTimeout } from '../data/sqliteBusyTimeout';
import { checkDatabaseInThread } from './collectorCheck';
import { collectorParking, type ParkedStore } from './collectorParking';
import type { BufferedResult, ResultKind, StoredResult } from './collectorResult';

/** Заполненный буфер не даёт начинать опрос; начатое дописывается. */
export const COLLECTOR_LIMIT_BYTES = 1024 ** 3;
const PARKED_LIMIT_BYTES = 100 * 1024 ** 2;
const CORRUPT_CODES = new Set([11, 26]);
/** Больше этого файл на старте не проверяется: проверка читает его целиком. */
const CHECK_NOW_BYTES = 64 * 1024 ** 2;

export interface CollectorLog {
  warn(context: Record<string, unknown>, message: string): void;
  info(context: Record<string, unknown>, message: string): void;
}

export interface CollectorBufferOptions {
  readonly log: CollectorLog;
  readonly limitBytes?: number;
  readonly parkedLimitBytes?: number;
  /** Только для проверки «диск полон»: предел файла в страницах. */
  readonly maxPages?: number;
  readonly checkNowBytes?: number;
}

export interface CollectorStats {
  readonly depth: number;
  readonly oldestReadAtMs?: number;
}

export interface CollectorBuffer extends ParkedStore {
  readonly epoch: string;
  append(result: BufferedResult): number | undefined;
  hasRoom(): boolean;
  /** Источники с непринятым результатом: очередь их повторно не берёт. */
  busySources(): ReadonlySet<string>;
  /** Самый старый после `afterSeq`. */
  next(afterSeq?: number): StoredResult | undefined;
  remove(seq: number): void;
  stats(): CollectorStats;
  /** Итог проверки файла; `false` — писать в него больше нельзя. */
  readonly checked: Promise<boolean>;
  close(): void;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS result (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, source_id TEXT NOT NULL, read_ms INTEGER NOT NULL,
  kind TEXT NOT NULL, error TEXT, new_items INTEGER, bytes INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  payload BLOB NOT NULL -- последней: колонки до неё читаются без страниц блоба
);
CREATE INDEX IF NOT EXISTS result_source ON result (source_id);
CREATE TABLE IF NOT EXISTS result_failed (
  seq INTEGER PRIMARY KEY, source_id TEXT NOT NULL, read_ms INTEGER NOT NULL, kind TEXT NOT NULL,
  error TEXT, new_items INTEGER, bytes INTEGER NOT NULL, reason TEXT NOT NULL, payload BLOB NOT NULL
);`;

interface ResultRow {
  readonly seq: number;
  readonly sourceId: string;
  readonly readAtMs: number;
  readonly kind: ResultKind;
  readonly error: string | null;
  readonly newItems: number | null;
  readonly payload: Uint8Array;
  readonly attempts: number;
}

function quickCheck(database: DatabaseSync): void {
  const check = database.prepare('PRAGMA quick_check(1)').get() as { quick_check: string };
  if (check.quick_check !== 'ok') {
    throw Object.assign(new Error(check.quick_check), { errcode: 11 });
  }
}

function openDatabase(path: string, maxPages: number | undefined, checkNow: boolean): DatabaseSync {
  const database = new DatabaseSync(path);
  try {
    applySqliteBusyTimeout(database);
    database.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL');
    if (checkNow) quickCheck(database);
    database.exec(SCHEMA);
    database
      .prepare("INSERT OR IGNORE INTO meta (key, value) VALUES ('epoch', ?)")
      .run(randomUUID());
    if (maxPages !== undefined) database.exec(`PRAGMA max_page_count = ${maxPages}`);
    return database;
  } catch (error) {
    database.close();
    throw error;
  }
}

/** Испорченный файл не удаляется: переименовывается вместе с журналом. */
function setAside(path: string): string {
  const aside = `${path}.corrupt-${Date.now()}`;
  for (const suffix of ['', '-wal', '-shm']) {
    if (existsSync(`${path}${suffix}`)) renameSync(`${path}${suffix}`, `${aside}${suffix}`);
  }
  return aside;
}

export function openCollectorBuffer(
  path: string,
  options: CollectorBufferOptions,
): CollectorBuffer | undefined {
  try {
    const marker = `${path}.bad`;
    if (existsSync(marker)) {
      options.log.warn({ path, aside: setAside(path) }, 'collector-buffer-set-aside');
      rmSync(marker);
    }
    const size = existsSync(path) ? statSync(path).size : 0;
    const checkNow = size <= (options.checkNowBytes ?? CHECK_NOW_BYTES);
    const database = openDatabase(path, options.maxPages, checkNow);
    return bufferOver(database, options, checkNow ? undefined : path);
  } catch (error) {
    const { message, errcode } = error as Error & { errcode?: number };
    const aside =
      errcode !== undefined && CORRUPT_CODES.has(errcode & 0xff) ? setAside(path) : undefined;
    options.log.warn({ path, reason: message, aside }, 'collector-buffer-unavailable');
    return undefined;
  }
}

/** Проверка после старта: испорченный файл помечается, следующий старт его заменит. */
function checkLater(path: string | undefined, log: CollectorLog): Promise<boolean> {
  if (!path) return Promise.resolve(true);
  return checkDatabaseInThread(path).then((ok) => {
    if (!ok) {
      writeFileSync(`${path}.bad`, '');
      log.warn({ path }, 'collector-buffer-check-failed');
    }
    return ok;
  });
}

function bufferOver(
  database: DatabaseSync,
  options: CollectorBufferOptions,
  uncheckedPath: string | undefined,
): CollectorBuffer {
  const { log, limitBytes = COLLECTOR_LIMIT_BYTES } = options;
  const parking = collectorParking(database, log, options.parkedLimitBytes ?? PARKED_LIMIT_BYTES);
  const used = database.prepare('SELECT coalesce(sum(bytes), 0) AS bytes FROM result');
  const sources = database.prepare('SELECT DISTINCT source_id AS sourceId FROM result');
  const remove = database.prepare('DELETE FROM result WHERE seq = ?');
  const { value: epoch } = database.prepare("SELECT value FROM meta WHERE key = 'epoch'").get() as {
    value: string;
  };

  const count = database.prepare('SELECT count(*) AS depth, min(read_ms) AS oldest FROM result');
  const append = appender(database, log);
  let damaged = false;
  const checked = checkLater(uncheckedPath, log).then((ok) => {
    damaged = !ok;
    return ok;
  });

  return {
    ...parking.store,
    epoch,
    checked,
    append: (result) => (damaged ? undefined : append(result)),
    stats: () => {
      const { depth, oldest } = count.get() as { depth: number; oldest: number | null };
      return { depth, ...(oldest === null ? {} : { oldestReadAtMs: oldest }) };
    },
    hasRoom: () => (used.get() as { bytes: number }).bytes < limitBytes,
    busySources: () =>
      new Set((sources.all() as Array<{ sourceId: string }>).map((row) => row.sourceId)),
    next: reader(database, parking.park),
    remove: (seq) => void remove.run(seq),
    close: () => database.close(),
  };
}

function appender(database: DatabaseSync, log: CollectorLog): CollectorBuffer['append'] {
  const insert = database.prepare(
    `INSERT INTO result (source_id, read_ms, kind, error, new_items, payload, bytes)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  return (result) => {
    try {
      const payload = zstdCompressSync(JSON.stringify(result.vacancies));
      const row = insert.run(
        result.sourceId,
        result.readAtMs,
        result.kind,
        result.error ?? null,
        result.newItems ?? null,
        payload,
        payload.byteLength,
      );
      return Number(row.lastInsertRowid);
    } catch (error) {
      log.warn(
        { sourceId: result.sourceId, reason: (error as Error).message },
        'collector-buffer-write-failed',
      );
      return undefined;
    }
  };
}

/** Самый старый читаемый результат после `afterSeq`; нечитаемый уходит в `result_failed`. */
function reader(
  database: DatabaseSync,
  park: (seq: number, reason: string) => void,
): CollectorBuffer['next'] {
  const oldest = database.prepare(
    `SELECT seq, source_id AS sourceId, read_ms AS readAtMs, kind, error, new_items AS newItems,
            payload, attempts
       FROM result WHERE seq > ? ORDER BY seq LIMIT 1`,
  );
  return (afterSeq = 0) => {
    for (;;) {
      const row = oldest.get(afterSeq) as unknown as ResultRow | undefined;
      if (!row) return undefined;
      try {
        return stored(row);
      } catch (error) {
        park(row.seq, `нечитаемое содержимое: ${(error as Error).message}`);
      }
    }
  };
}

function stored(row: ResultRow): StoredResult {
  const { payload, error, newItems, ...rest } = row;
  return {
    ...rest,
    ...(error === null ? {} : { error }),
    ...(newItems === null ? {} : { newItems }),
    vacancies: JSON.parse(zstdDecompressSync(payload).toString('utf8')),
  };
}
