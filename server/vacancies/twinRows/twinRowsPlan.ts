/**
 * B973: накопленные строки одной вакансии Oracle под разными досками узла. Приём новых повторов уже
 * не пишет (`oracleTwins`), здесь решается, какие из прежних строк лишние. Только чтение.
 *
 * Лишняя уходит, только когда вакансию держит другая строка той же карточки: её доска читается,
 * строку видели не позже трёх дней назад, компания та же и текст не беднее. Всё остальное остаётся.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { VacancyCluster } from '../../domain/unifiedVacancy';
import { heldByPeople } from '../cardMerge/cardMergePlan';
import { oracleNodeOf } from '../oracleTwins';
import { poolPayload } from '../poolText';

const DAY_MS = 24 * 60 * 60_000;
export const SEEN_WITHIN_MS = 3 * DAY_MS;
/**
 * Карточка, где источников больше, остаётся как есть: её целиком разбирают под блокировкой записи, а
 * предел порции проверяется только между карточками. Репетиция 30.12: до 200 источников карточка
 * писалась не дольше 33 мс, больше — до 69 мс, а с тысячами источников порция держала базу 1,7 с.
 */
export const MAX_CARD_SOURCES = 200;
/** Тяжелее не разбирается и ради счёта: у 200 источников выходило до 55 КБ. */
const MAX_COUNTED_BYTES = 256 * 1024;

export function groupedBy<Item, Key>(
  items: readonly Item[],
  keyOf: (item: Item) => Key,
): Map<Key, Item[]> {
  const groups = new Map<Key, Item[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
}

export interface TwinBoard {
  readonly id: string;
  /** Последнее чтение удалось. */
  readonly read: boolean;
}

export type TwinNodes = ReadonlyMap<string, readonly TwinBoard[]>;

/** Узлы Oracle, у которых досок больше одной, по алфавиту: по нему идёт проход. */
export function twinNodes(db: DatabaseSync): TwinNodes {
  const boards = db
    .prepare(
      `SELECT source_id AS id, last_status = 'healthy' AS read FROM vacancy_source_state
        WHERE (source_id >= 'ats-oracle-' AND source_id < 'ats-oracle.')
           OR (source_id >= 'src-fh-oracle-' AND source_id < 'src-fh-oracle.')`,
    )
    .all() as { id: string; read: number | null }[];
  const byNode = groupedBy(boards, (board) => oracleNodeOf(board.id));
  return new Map(
    [...byNode]
      .flatMap(([node, list]) =>
        node && list.length > 1
          ? [[node, list.map(({ id, read }) => ({ id, read: read === 1 }))] as const]
          : [],
      )
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  );
}

const numberOf = (board: string, id: string): string => id.slice(board.length + 1);

/** Номера, открытые на нескольких досках узла. Доски читаются по одной: у крупных тысячи строк. */
export async function twinNumbers(
  db: DatabaseSync,
  boards: readonly TwinBoard[],
  rest: () => Promise<unknown>,
): Promise<string[]> {
  const read = db.prepare(
    'SELECT id FROM vacancy_pool_index WHERE source_id = ? AND expired = 0 AND is_active = 1',
  );
  const seen = new Set<string>();
  const twins = new Set<string>();
  for (const board of boards) {
    for (const { id } of read.all(board.id) as { id: string }[]) {
      const number = numberOf(board.id, id);
      if (seen.has(number)) twins.add(number);
      else seen.add(number);
    }
    await rest();
  }
  return [...twins];
}

export type TwinSkip =
  /** Никто не видел вакансию три дня на читающейся доске: открыта ли она, неизвестно. */
  | 'stale'
  /** Лишняя строка в другой карточке или без неё. */
  | 'otherCard'
  | 'company'
  /** У лишней описание полнее. */
  | 'text'
  /** В карточке больше `MAX_CARD_SOURCES` источников. */
  | 'large'
  | 'people';

export interface TwinGroup {
  readonly number: string;
  readonly cardId: string;
  readonly keeper: { readonly id: string; readonly url: string };
  readonly extras: readonly string[];
}

export interface TwinVerdict {
  readonly groups: readonly TwinGroup[];
  readonly skipped: Readonly<Record<TwinSkip, number>>;
}

export const NO_SKIPS: Readonly<Record<TwinSkip, number>> = {
  stale: 0,
  otherCard: 0,
  company: 0,
  text: 0,
  large: 0,
  people: 0,
};

interface TwinRow {
  readonly id: string;
  readonly url: string;
  readonly fresh: boolean;
  readonly cards: readonly string[];
  readonly companies: ReadonlySet<string>;
  /** Знаков в самом полном описании: оно бывает и в пакете текста, и прямо в записи. */
  readonly text: number;
  readonly seenMs: number;
}

/** Доска без компании записана под именем своего узла (`eijc-fa-…-com-cx`): это не компания. */
function namedOnly(board: string, companies: readonly { readonly k: string }[]): string[] {
  const node = oracleNodeOf(board);
  return companies.map(({ k }) => k).filter((key) => !node || !key.startsWith(node));
}

function textLength(payload: string): number {
  const { description, fullDescription } = JSON.parse(payload) as Record<string, unknown>;
  return Math.max(
    ...[description, fullDescription].map((text) =>
      typeof text === 'string' ? text.trim().length : 0,
    ),
  );
}

/** Разница до десятой части — пробелы и разметка, а не другое описание. */
const isPoorer = (text: number, other: number): boolean => text * 1.1 < other;

function rowReader(db: DatabaseSync, boards: readonly TwinBoard[], now: number) {
  const row = db.prepare(
    `SELECT i.id, coalesce(i.url, '') AS url, coalesce(i.observed_ms, 0) AS seenMs,
            ${poolPayload('p')} AS payload
       FROM vacancy_pool_index i JOIN vacancy_pool p ON p.id = i.id
      WHERE i.id = ? AND i.expired = 0 AND i.is_active = 1 AND p.expired_at IS NULL`,
  );
  const cards = db.prepare(
    "SELECT cluster_id AS id FROM vacancy_cluster_keys WHERE kind = 'member' AND key = ?",
  );
  const own = db.prepare('SELECT company_key AS k FROM vacancy_company WHERE vacancy_id = ?');
  const placed = db.prepare(
    'SELECT company_key AS k FROM company_placement WHERE source_id = ? AND company_key IS NOT NULL',
  );
  const boardCompany = new Map(
    boards.map(({ id }) => [id, namedOnly(id, placed.all(id) as { k: string }[])]),
  );
  return (board: TwinBoard, number: string): TwinRow | undefined => {
    const id = `${board.id}:${number}`;
    const found = row.get(id) as
      { id: string; url: string; seenMs: number; payload: string } | undefined;
    if (!found) return undefined;
    return {
      id,
      url: found.url,
      seenMs: found.seenMs,
      fresh: board.read && found.seenMs >= now - SEEN_WITHIN_MS,
      cards: (cards.all(id) as { id: string }[]).map((card) => card.id),
      companies: new Set([
        ...boardCompany.get(board.id)!,
        ...namedOnly(board.id, own.all(id) as { k: string }[]),
      ]),
      text: textLength(found.payload),
    };
  };
}

/**
 * Кто остаётся: сначала доска, записанная за компанией, затем строка с полным текстом, затем та, чьим id
 * названа карточка, затем виденная последней; id решает, чтобы два прохода выбрали одно и то же.
 */
function keeperOf(rows: readonly TwinRow[]): TwinRow | undefined {
  const fullest = Math.max(...rows.map((row) => row.text));
  const rank = (row: TwinRow) =>
    (row.companies.size > 0 ? 4 : 0) +
    (isPoorer(row.text, fullest) ? 0 : 2) +
    (row.cards[0] === `cluster-${row.id}` ? 1 : 0);
  return rows
    .filter((row) => row.fresh && row.cards.length === 1)
    .sort((a, b) => rank(b) - rank(a) || b.seenMs - a.seenMs || (a.id < b.id ? -1 : 1))[0];
}

function skipOf(extra: TwinRow, keeper: TwinRow): TwinSkip | undefined {
  if (extra.cards.length !== 1 || extra.cards[0] !== keeper.cards[0]) return 'otherCard';
  if ([...extra.companies].some((company) => !keeper.companies.has(company))) return 'company';
  return isPoorer(keeper.text, extra.text) ? 'text' : undefined;
}

/** Размер берётся из заголовка строки: самые тяжёлые карточки не читаются вовсе. */
function isLargeCard(db: DatabaseSync): (cardId: string) => boolean {
  const card = db.prepare(
    `SELECT CASE WHEN octet_length(cluster_json) > ${MAX_COUNTED_BYTES} THEN 1
                 ELSE json_array_length(cluster_json, '$.sources') > ${MAX_CARD_SOURCES} END AS large
       FROM vacancy_clusters WHERE id = ?`,
  );
  return (cardId) => (card.get(cardId) as { large: number | null } | undefined)?.large === 1;
}

/** Карточки, на которые ссылаются люди и подборки: правило то же, что у склейки (B910). */
function peopleCards(
  db: DatabaseSync,
  groups: readonly TwinGroup[],
  now: number,
): ReadonlySet<string> {
  const read = db.prepare('SELECT cluster_json AS json FROM vacancy_clusters WHERE id = ?');
  const clusters = [...new Set(groups.map((group) => group.cardId))].flatMap((id) => {
    const row = read.get(id) as { json: string } | undefined;
    return row ? [JSON.parse(row.json) as VacancyCluster] : [];
  });
  return clusters.length > 0 ? heldByPeople(db, clusters, now) : new Set();
}

/** Приговор пачке номеров; тем же правилом она проверяется ещё раз под блокировкой записи. */
export function judgeTwins(
  db: DatabaseSync,
  boards: readonly TwinBoard[],
  numbers: readonly string[],
  now: number,
): TwinVerdict {
  const read = rowReader(db, boards, now);
  const isLarge = isLargeCard(db);
  const skipped = { ...NO_SKIPS };
  const found: TwinGroup[] = [];
  for (const number of numbers) {
    const rows = boards.flatMap((board) => read(board, number) ?? []);
    if (rows.length < 2) continue;
    const keeper = keeperOf(rows);
    if (!keeper) {
      skipped.stale += rows.length - 1;
      continue;
    }
    const extras: string[] = [];
    for (const row of rows) {
      if (row === keeper) continue;
      const reason = skipOf(row, keeper);
      if (reason) skipped[reason] += 1;
      else extras.push(row.id);
    }
    if (extras.length === 0) continue;
    const { id, url } = keeper;
    const cardId = keeper.cards[0]!;
    if (isLarge(cardId)) skipped.large += extras.length;
    else found.push({ number, cardId, keeper: { id, url }, extras });
  }
  const held = peopleCards(db, found, now);
  const groups = found.filter((group) => !held.has(group.cardId));
  for (const group of found) if (held.has(group.cardId)) skipped.people += group.extras.length;
  return { groups, skipped };
}
