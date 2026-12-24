import { asArray, numeric, record } from '../jsonVacancyRecord';
import type { FeedClient } from './feedClient';
import type { Row } from './feedKit';

/** Список вакансий доски Oracle: постраничное чтение и признак, что прочитана вся доска. */

/** Пока доску листают, вакансии закрываются и список сдвигается: страницы перекрываются. */
const OVERLAP = 10;
/** Дальше этого смещения Oracle отвечает пустым списком и `TotalJobsCount: 0` (замер 24.12). */
export const ORACLE_API_CAP = 10_000;
/** Новых строк за опрос у досок, читаемых порциями (по аналогии с sitemap, B641). */
export const ORACLE_ROWS_PER_POLL = 1_500;

/**
 * B911: первые десять досок, читаемых целиком за один опрос. Снятие вакансий идёт только после
 * полного чтения, а порциями крупная доска не дочитывалась. Расширять после замера на проде.
 * Ключи строчными: раздел сайта приходит из адреса и бывает `CX_1` и `cx_1` (прод 24.12).
 * `emit…/CX_2001` не взята: все её номера есть в `emit…/jobsearch`.
 */
export const ORACLE_FULL_READ_BOARDS: ReadonlySet<string> = new Set([
  'hdox.fa.us6.oraclecloud.com/cx_1',
  'evac.fa.us2.oraclecloud.com/jobsearch',
  'fa-evxo-saasfaprod1.fa.ocs.oraclecloud.com/jobsearch',
  'ebwh.fa.us2.oraclecloud.com/cx_1001',
  'ibnjjb.fa.ocs.oraclecloud.com/cx_1',
  'ibpcjb.fa.ocs.oraclecloud.com/cx_1',
  'emit.fa.ca3.oraclecloud.com/jobsearch',
  'eofd.fa.us6.oraclecloud.com/cx_3002',
  'ecvz.fa.us2.oraclecloud.com/jobsearch',
  'fa-euwp-saasfaprod1.fa.ocs.oraclecloud.com/cx_1',
]);

/** Смещение, с которого следующий опрос продолжает доску, читаемую порциями. */
const oracleOffsets = new Map<string, number>();

export function resetOracleCursors(): void {
  oracleOffsets.clear();
}

interface OracleBoardRead {
  readonly board: string;
  readonly pageUrl: (offset: number) => string;
  readonly toRow: (item: Record<string, unknown>) => Row;
}

interface OraclePage {
  readonly total: number | undefined;
  readonly rows: Row[];
}

async function readPage(client: FeedClient, read: OracleBoardRead, offset: number) {
  const payload = await client.getJson(read.pageUrl(offset));
  const first = record(asArray(record(payload).items)?.[0]);
  const rows = (asArray(first.requisitionList) ?? []).map(record).map(read.toRow);
  return { total: numeric(first.TotalJobsCount), rows } satisfies OraclePage;
}

/**
 * Полным чтение считается, только если доска пройдена с начала до конца за один опрос и уникальных
 * номеров не меньше последнего ненулевого счётчика. Круг из нескольких опросов всегда частичный:
 * между опросами вакансии закрываются, список сдвигается, и закрытые заменяют в счёте пропущенные
 * живые. Пустая страница (в том числе первая: одного такого ответа для снятия мало), нет счётчика,
 * ошибка или предел площадки — тоже частичное, и тогда ничего не снимается.
 */
export async function readOracleBoard(
  client: FeedClient,
  delayMs: number,
  read: OracleBoardRead,
): Promise<{ rows: Row[]; partial: boolean }> {
  const whole = ORACLE_FULL_READ_BOARDS.has(read.board.toLowerCase());
  const start = whole ? 0 : (oracleOffsets.get(read.board) ?? 0);
  const rows = new Map<string, Row>();
  const unfinished = () => ({ rows: [...rows.values()], partial: true });
  let offset = start;
  let total: number | undefined;
  let ended = false;
  let unreadable = false;
  // Целую доску останавливает смещение (предел площадки), а не число строк.
  while (!ended && (whole || rows.size < ORACLE_ROWS_PER_POLL)) {
    if (offset > 0) await client.pause(delayMs);
    let page: OraclePage;
    try {
      page = await readPage(client, read, offset);
    } catch (error) {
      // Первая страница опроса падает громко; дальше — отдаём уже прочитанное.
      if (rows.size === 0) throw error;
      if (!whole) oracleOffsets.set(read.board, offset);
      return unfinished();
    }
    // За пределом и при сбое площадка отвечает `TotalJobsCount: 0`: прежний счётчик сохраняется.
    total = page.total || total;
    const reached = offset + page.rows.length;
    for (const row of page.rows) rows.set(row.externalId, row);
    unreadable = page.rows.length === 0 || page.total === undefined;
    ended = unreadable || total === undefined || reached >= total || reached >= ORACLE_API_CAP;
    // Страницу короче перекрытия не с чем перекрывать: идём за неё целиком.
    offset += page.rows.length > OVERLAP ? page.rows.length - OVERLAP : page.rows.length;
  }
  if (!ended) {
    if (!whole) oracleOffsets.set(read.board, offset);
    return unfinished();
  }
  oracleOffsets.delete(read.board);
  if (start > 0 || unreadable || total === undefined || rows.size < total) return unfinished();
  return { rows: [...rows.values()], partial: false };
}
