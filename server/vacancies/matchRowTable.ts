/**
 * B878: `vacancy_match_row` — та же проекция, что в `vacancy_cluster_input`, вдвое короче
 * (`matchRowCodec`). Читатели берут строку отсюда, а если её нет — прежнюю.
 *
 * Пока прежняя таблица не перенесена, сюда идут только новые записи и те, что здесь уже есть:
 * вторая копия каждой обойдённой вакансии заняла бы ≈4 ГБ. Остальные читаются из прежней таблицы,
 * где они свежие.
 *
 * Прошлый выпуск пишет только прежнюю таблицу. Триггеры снимают короткую строку при каждой такой
 * записи, поэтому после отката и возврата она не бывает старше прежней.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { packMatchRow, readMatchRow } from './matchRowCodec';

/** Между id и массивом; id с переводом строки `packMatchRow` хранит обычным JSON. */
const SEPARATOR = '\n';

const packed = (id: string, column: string): string =>
  `(SELECT ${column} FROM vacancy_match_row mr WHERE mr.id = ${id})`;
const plain = (id: string): string =>
  `(SELECT mc.cluster_json FROM vacancy_cluster_input mc WHERE mc.id = ${id})`;

/** SQL: проекция записи `id` для `parseMatchPayload`; `NULL`, если её нет. */
export const matchPayload = (id: string): string =>
  `coalesce(${packed(id, `CASE WHEN substr(mr.pack, 1, 1) = '[' THEN mr.id || char(10) || mr.pack ELSE mr.pack END`)}, ${plain(id)})`;

/** SQL: проекция записи `id` для `matchField`. */
export const matchSource = (id: string): string =>
  `coalesce(${packed(id, 'mr.pack')}, ${plain(id)})`;

/** Две таблицы проекций для обхода по номеру строки: запись, лежащая в обеих, берётся из короткой. */
export const MATCH_ROW_SCANS: readonly { readonly table: string; readonly rows: string }[] = [
  {
    table: 'vacancy_match_row',
    rows: 'SELECT id, pack AS projection FROM vacancy_match_row WHERE rowid > ? AND rowid <= ?',
  },
  {
    table: 'vacancy_cluster_input',
    rows: `SELECT id, cluster_json AS projection FROM vacancy_cluster_input o WHERE rowid > ? AND rowid <= ?
      AND NOT EXISTS (SELECT 1 FROM vacancy_match_row mr WHERE mr.id = o.id)`,
  },
];

/** SQL: у записи `id` нет проекции ни в одной из таблиц. */
export const matchRowMissing = (id: string): string =>
  `(NOT EXISTS (SELECT 1 FROM vacancy_match_row mr WHERE mr.id = ${id})
    AND NOT EXISTS (SELECT 1 FROM vacancy_cluster_input mc WHERE mc.id = ${id}))`;

/** SQL: проекция `source` лежит массивом. */
const isPacked = (source: string): string => `substr(${source}, 1, 1) = '['`;

/** Места полей в массиве `matchRowCodec`; ноль там означает «поля нет». */
const PLACES = { title: 1, company: 2, location: 3, remoteScope: 14 } as const;

/** SQL: поле проекции `source` (`matchSource`), в каком бы виде она ни лежала. */
export function matchField(source: string, field: string): string {
  const key = field.split('.')[0]!;
  const place = PLACES[key as keyof typeof PLACES];
  const short =
    key === 'isRemote'
      ? `nullif(json_extract(${source}, '$[4]'), 2)`
      : place === undefined
        ? `json_extract(${source}, '$[15].${field}')`
        : `nullif(json_extract(${source}, '$[${place}]'), 0)`;
  return `CASE WHEN ${isPacked(source)} THEN ${short} ELSE json_extract(${source}, '$.${field}') END`;
}

/** SQL: ссылка записи `id`; в массиве вместо внешнего id стоит знак `matchRowCodec`. */
export const matchUrl = (source: string, id: string): string =>
  `CASE WHEN ${isPacked(source)}
    THEN replace(json_extract(${source}, '$[7]'), char(1), substr(${id}, json_extract(${source}, '$[8]') + 2))
    ELSE json_extract(${source}, '$.url') END`;

/** Проекция из `matchPayload` или обычная запись пула; испорченная строка бросает исключение. */
export function parseMatchPayload(payload: string): unknown {
  if (payload.startsWith('{')) return JSON.parse(payload);
  const end = payload.indexOf(SEPARATOR);
  return end < 0
    ? JSON.parse(payload)
    : readMatchRow(payload.slice(0, end), payload.slice(end + 1));
}

/** Записывает проекцию; зовётся внутри транзакции записи. */
export function matchRowWriter(
  database: DatabaseSync,
): (id: string, projection: UnifiedVacancy) => void {
  const wanted = database.prepare(
    `SELECT EXISTS (SELECT 1 FROM vacancy_match_row WHERE id = ?1)
         OR NOT EXISTS (SELECT 1 FROM vacancy_cluster_input WHERE id = ?1) AS wanted`,
  );
  const putPlain = database.prepare(
    `INSERT INTO vacancy_cluster_input (id, cluster_json) VALUES (?, ?)
     ON CONFLICT(id) DO UPDATE SET cluster_json = excluded.cluster_json`,
  );
  const putPacked = database.prepare(
    `INSERT INTO vacancy_match_row (id, pack) VALUES (?, ?)
     ON CONFLICT(id) DO UPDATE SET pack = excluded.pack`,
  );
  return (id, projection) => {
    // До записи в прежнюю таблицу: её триггер снимает короткую строку.
    const row = wanted.get(id) as { wanted: number };
    putPlain.run(id, JSON.stringify(projection));
    if (row.wanted === 1) putPacked.run(id, packMatchRow(id, projection));
  };
}
