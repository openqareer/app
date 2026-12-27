/**
 * B878: `vacancy_match_row` — та же проекция, что в `vacancy_cluster_input`, вдвое короче
 * (`matchRowCodec`). Читатели берут строку отсюда, а если её нет — прежнюю.
 *
 * Пишется только новая таблица (`matchRowWriter`), прежние строки переносит обслуживание
 * (`matchRowMove`). Прежняя таблица остаётся пустой: прошлый выпуск, на который можно
 * откатиться, пишет в обе и читает обе. Его запись в прежнюю снимает короткую строку триггером,
 * поэтому более старой копии рядом со свежей не бывает.
 */
import { readMatchRow } from './matchRowCodec';

/** Между id и массивом; id с переводом строки `packMatchRow` хранит обычным JSON. */
const SEPARATOR = '\n';

const packed = (id: string, column: string): string =>
  `(SELECT ${column} FROM vacancy_match_row mr WHERE mr.id = ${id})`;
const plain = (id: string): string =>
  `(SELECT mc.cluster_json FROM vacancy_cluster_input mc WHERE mc.id = ${id})`;

/**
 * B941: у записи `id` есть сама запись пула. Прежняя уборка удаляла запись и оставляла строку
 * индекса с проекцией (прод 25.12: 11 тыс.) — по ним подбор показывал вакансию, которую нечем
 * открыть. Проверка идёт по первичному ключу и только у уже отобранных строк.
 */
export const hasPoolRecord = (id: string): string =>
  `EXISTS (SELECT 1 FROM vacancy_pool pr WHERE pr.id = ${id})`;

/** SQL: проекция записи `id` для `parseMatchPayload`; `NULL`, если её нет. */
export const matchPayload = (id: string): string =>
  `coalesce(${packed(id, `CASE WHEN substr(mr.pack, 1, 1) = '[' THEN mr.id || char(10) || mr.pack ELSE mr.pack END`)}, ${plain(id)})`;

/** SQL: проекция записи `id` для `matchField`. */
export const matchSource = (id: string): string =>
  `coalesce(${packed(id, 'mr.pack')}, ${plain(id)})`;

/**
 * Две таблицы проекций для обхода по номеру строки; запись, лежащая в обеих, берётся из короткой.
 * Прежняя идёт первой: строка, переехавшая во время обхода, встретится в короткой. При обратном
 * порядке её не увидел бы никто. Прочитанная до переезда встретится дважды — для долей это не важно.
 */
export const MATCH_ROW_SCANS: readonly { readonly table: string; readonly rows: string }[] = [
  {
    table: 'vacancy_cluster_input',
    rows: `SELECT id, cluster_json AS projection FROM vacancy_cluster_input o WHERE rowid > ? AND rowid <= ?
      AND NOT EXISTS (SELECT 1 FROM vacancy_match_row mr WHERE mr.id = o.id)`,
  },
  {
    table: 'vacancy_match_row',
    rows: 'SELECT id, pack AS projection FROM vacancy_match_row WHERE rowid > ? AND rowid <= ?',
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
