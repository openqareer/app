/**
 * B878: сжатые поля двух служебных хранилищ — `freehire_company_source_candidates.evidence` и
 * прежнее состояние кластера в `cluster_split_journal`. Читать и писать их только через этот
 * модуль: на сжатой карточке `json_each(evidence, '$.jobs')` не падает, а молча возвращает пусто.
 *
 * Карточка: `{"z":"<zlib, base64>","b":<число досок>}` — правильный JSON, запросы прежнего выпуска
 * на ней не падают. Журнал: четыре поля одним куском `zlib:<base64>` в `old_cluster_json`, в
 * остальных голая метка — намеренно не JSON: откат разбиения прежним выпуском должен упасть и
 * отменить транзакцию, а не записать сжатое в карточку.
 */
import { deflateSync, inflateSync } from 'node:zlib';

export type StorePackMode = 'off' | 'dry' | 'on' | 'back';

export function storePackMode(value: string | undefined): StorePackMode {
  return value === 'dry' || value === 'on' || value === 'back' ? value : 'off';
}

/** Новые строки сжимаются только при `on`: иначе `back` не закончился бы, а выпуск нельзя откатить. */
export const packsNewRows = (): boolean =>
  storePackMode(process.env.OPENQAREER_STORE_PACK) === 'on';

/** Строка длиннее остаётся как есть: сжатие десятков мегабайт держало бы цикл событий секундами. */
export const MAX_PACKED_ROW_BYTES = 4 * 1024 * 1024;

/** Новую строку сжимают внутри чужой транзакции; длиннее — запишется обычной, её сожмёт проход. */
const MAX_NEW_ROW_BYTES = 256 * 1024;

const LEVEL = 6;
const EVIDENCE = /^\{"z":"([A-Za-z0-9+/]+={0,2})","b":\d+\}$/;
const JOURNAL_MARK = 'zlib:';

const deflated = (text: string): string =>
  deflateSync(Buffer.from(text, 'utf8'), { level: LEVEL }).toString('base64');
const inflated = (base64: string): string =>
  inflateSync(Buffer.from(base64, 'base64')).toString('utf8');

/** Сколько досок на карточке; `undefined` — карточка не читается, её не сжимаем. */
function boardCount(evidence: string): number | undefined {
  try {
    const boards = (JSON.parse(evidence) as { boards?: unknown } | null)?.boards;
    return Array.isArray(boards) ? boards.length : 0;
  } catch {
    return undefined;
  }
}

export const isPackedEvidence = (stored: string): boolean => EVIDENCE.test(stored);

/** Карточка в том виде, в котором её записали. */
export function readEvidence(stored: string): string {
  const packed = EVIDENCE.exec(stored);
  return packed ? inflated(packed[1]!) : stored;
}

/** Сжатая карточка; не читается, слишком велика или короче не стала — прежняя. */
export function packEvidence(evidence: string): string {
  const bytes = Buffer.byteLength(evidence);
  if (bytes > MAX_PACKED_ROW_BYTES || isPackedEvidence(evidence)) return evidence;
  const boards = boardCount(evidence);
  if (boards === undefined) return evidence;
  const packed = `{"z":"${deflated(evidence)}","b":${boards}}`;
  return packed.length < bytes ? packed : evidence;
}

export const evidenceForStore = (evidence: string): string =>
  packsNewRows() && Buffer.byteLength(evidence) <= MAX_NEW_ROW_BYTES
    ? packEvidence(evidence)
    : evidence;

/** SQL: на карточке есть доски, в обоих видах. `column` — столбец этой таблицы с псевдонимом. */
export const evidenceHasBoardsSql = (column: string): string =>
  `(json_array_length(${column}, '$.boards') > 0 OR json_extract(${column}, '$.b') > 0)`;

export interface JournalState {
  readonly old_cluster_json: string;
  readonly old_representative: string | null;
  readonly old_keys_json: string;
  readonly old_catalog_json: string;
}

export const isPackedJournal = (state: Pick<JournalState, 'old_cluster_json'>): boolean =>
  state.old_cluster_json.startsWith(JOURNAL_MARK);

/** Строка журнала с прежними полями; остальные столбцы проходят насквозь. */
export function readJournalState<T extends JournalState>(row: T): T {
  if (!isPackedJournal(row)) return row;
  const [cluster, representative, keys, catalog] = JSON.parse(
    inflated(row.old_cluster_json.slice(JOURNAL_MARK.length)),
  ) as [string, string | null, string, string];
  return {
    ...row,
    old_cluster_json: cluster,
    old_representative: representative,
    old_keys_json: keys,
    old_catalog_json: catalog,
  };
}

const stateBytes = (state: JournalState): number =>
  Buffer.byteLength(state.old_cluster_json) +
  Buffer.byteLength(state.old_representative ?? '') +
  Buffer.byteLength(state.old_keys_json) +
  Buffer.byteLength(state.old_catalog_json);

/** Четыре поля одним куском: представитель почти повторяет кластер, вместе они короче. */
export function packJournalState(state: JournalState): JournalState {
  const bytes = stateBytes(state);
  if (bytes > MAX_PACKED_ROW_BYTES || isPackedJournal(state)) return state;
  // JSON отличает отсутствующего представителя (NULL) от пустой строки.
  const packed: JournalState = {
    old_cluster_json: `${JOURNAL_MARK}${deflated(
      JSON.stringify([
        state.old_cluster_json,
        state.old_representative,
        state.old_keys_json,
        state.old_catalog_json,
      ]),
    )}`,
    old_representative: JOURNAL_MARK,
    old_keys_json: JOURNAL_MARK,
    old_catalog_json: JOURNAL_MARK,
  };
  return stateBytes(packed) < bytes ? packed : state;
}

export const journalStateForStore = (state: JournalState): JournalState =>
  packsNewRows() && stateBytes(state) <= MAX_NEW_ROW_BYTES ? packJournalState(state) : state;
