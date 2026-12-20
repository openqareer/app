/**
 * B878: описания вакансии — половина записи пула. Они могут лежать сжатыми в
 * `vacancy_pool_text`; в `payload` тогда остаётся пустое описание.
 * Читать запись пула нужно только через `poolPayload()`: он отдаёт прежний
 * JSON целиком. Строки без пакета читаются без изменений.
 *
 * Отдельная таблица, а не колонка: `ADD COLUMN` на STRICT-таблице проверяет все
 * строки и держал запись на проде минутами (17.12, #1990).
 */
import type { DatabaseSync } from 'node:sqlite';
import { zstdCompressSync, zstdDecompressSync } from 'node:zlib';

/** Создаётся мгновенно при любом размере пула; пакет уходит вместе со своей записью. */
export const VACANCY_POOL_TEXT_TABLE = `
CREATE TABLE IF NOT EXISTS vacancy_pool_text (
  id TEXT PRIMARY KEY,
  pack BLOB NOT NULL
) STRICT;
CREATE TRIGGER IF NOT EXISTS vacancy_pool_text_drop AFTER DELETE ON vacancy_pool
BEGIN
  DELETE FROM vacancy_pool_text WHERE id = old.id;
END;
`;

const PACKED_FIELDS = ['description', 'fullDescription'] as const;
/** Короче этого сжатие не окупает заголовок и колонку. */
const PACK_FROM_BYTES = 512;
const FUNCTION_NAME = 'oq_pool_payload';
const BROKEN_REPORT_EVERY_MS = 60_000;
const registered = new WeakSet<DatabaseSync>();

export interface PackedPayload {
  readonly payload: string;
  readonly textPack: Uint8Array | null;
}

export function packPayload(payload: string): PackedPayload {
  const record = JSON.parse(payload) as Record<string, unknown>;
  const texts = Object.fromEntries(
    PACKED_FIELDS.filter((field) => typeof record[field] === 'string' && record[field]).map(
      (field) => [field, record[field]],
    ),
  );
  const json = JSON.stringify(texts);
  if (Buffer.byteLength(json) < PACK_FROM_BYTES) return { payload, textPack: null };
  const emptied = Object.fromEntries(Object.keys(texts).map((field) => [field, '']));
  return { payload: JSON.stringify({ ...record, ...emptied }), textPack: zstdCompressSync(json) };
}

/** Непустое поле `payload` новее пакета: его мог записать сервер без сжатия. */
export function unpackPayload(payload: string, textPack: Uint8Array): string {
  try {
    const record = JSON.parse(payload) as Record<string, unknown>;
    const texts = JSON.parse(zstdDecompressSync(textPack).toString()) as Record<string, unknown>;
    const restored = Object.entries(texts).filter(([field]) => !record[field]);
    return JSON.stringify({ ...record, ...Object.fromEntries(restored) });
  } catch (error: unknown) {
    // Испорченный пакет не прячет вакансию: остаётся всё, кроме описания.
    reportBrokenPack(payload, error);
    return payload;
  }
}

let brokenPacks = 0;
let brokenReportedAt = -BROKEN_REPORT_EVERY_MS;

/** Не чаще раза в минуту, со счётчиком: чтение идёт страницами, журнал не должен захлебнуться. */
function reportBrokenPack(payload: string, error: unknown): void {
  brokenPacks += 1;
  const now = performance.now();
  if (now - brokenReportedAt < BROKEN_REPORT_EVERY_MS) return;
  brokenReportedAt = now;
  console.warn(
    JSON.stringify({
      event: 'vacancy-pool-text-pack-broken',
      count: brokenPacks,
      vacancyId: /^\{"id":"([^"]{1,200})"/u.exec(payload)?.[1],
      code: (error as { code?: string }).code ?? (error as Error).name,
    }),
  );
}

/**
 * Кто переписывает описания записи, пишет новый пакет или снимает прежний.
 * Триггером это не сделать: переименование компании тоже переписывает
 * `payload`, а пакет ему нужно сохранить.
 */
export function poolTextWriter(database: DatabaseSync) {
  const put = database.prepare('INSERT OR REPLACE INTO vacancy_pool_text (id, pack) VALUES (?, ?)');
  const drop = database.prepare('DELETE FROM vacancy_pool_text WHERE id = ?');
  return (id: string, pack: Uint8Array | null = null): void => {
    if (pack) put.run(id, pack);
    else drop.run(id);
  };
}

/** Функцию SQLite нужно объявить на каждом соединении, читающем пул. */
export function registerPoolText(database: DatabaseSync): void {
  if (registered.has(database)) return;
  database.function(FUNCTION_NAME, { deterministic: true }, (payload, textPack) =>
    unpackPayload(payload as string, textPack as Uint8Array),
  );
  registered.add(database);
}

/** Строка пула в запросе: псевдоним таблицы или само её имя. */
const rowOf = (alias: string): string => `${alias || 'vacancy_pool'}.`;

/** SQL-выражение пакета записи; `NULL`, если запись не сжата. */
export function poolTextPack(alias = ''): string {
  return `(SELECT t.pack FROM vacancy_pool_text t WHERE t.id = ${rowOf(alias)}id)`;
}

/** SQL-выражение полной записи пула; `alias` — имя таблицы в запросе. */
export function poolPayload(alias = ''): string {
  const row = rowOf(alias);
  return `coalesce((SELECT ${FUNCTION_NAME}(${row}payload, t.pack) FROM vacancy_pool_text t WHERE t.id = ${row}id), ${row}payload)`;
}

/**
 * Для читателей в отдельном процессе, где функции SQLite нет: запрос отдаёт
 * `payload` и `textPack`, а запись собирается здесь.
 */
export function rowPayload(row: { payload: string; textPack?: Uint8Array | null }): string {
  return row.textPack ? unpackPayload(row.payload, row.textPack) : row.payload;
}
