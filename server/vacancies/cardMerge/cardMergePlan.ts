/**
 * B910: одна вакансия Oracle стоит на нескольких карточках, потому что доски одного узла принесли
 * одни и те же номера. План строится только чтением: какая карточка уходит и в какую.
 *
 * Карточка держит и несколько номеров сразу (одно название в разных городах), поэтому общий номер
 * сам по себе не повод: так соединились бы Foreman и Civil Foreman. Уходит только та, чьи живые
 * номера все уже есть у главной, с тем же названием и компанией и без чужих источников.
 *
 * Номер в главной ещё не значит, что человек увидит там эту работу: страница показывает текст одной
 * записи (`textRecordIdOf`). В 20 парах из 50 главная показывала другую работу с тем же названием,
 * поэтому сводятся только страницы с одним номером или с одним по сути текстом.
 */
import type { DatabaseSync } from 'node:sqlite';
import type { UnifiedVacancy, VacancyCluster } from '../../domain/unifiedVacancy';
import { publicCatalogEntrySql } from '../catalogTextHidden';
import { textRecordIdOf } from '../catalogTextRecord';
import { tableExists } from '../clusterSplit';
import { directlyReferenced } from '../expiredPurgeReferences';
import { oracleNodeOf } from '../oracleTwins';
import { poolPayload, registerPoolText } from '../poolText';
import { LIVENESS_REQUEST_TTL_MS } from '../selectionLiveness';
import { compareWork, triplesOf as triplesOfRecord } from '../sameWork';
import type { TextTriples } from '../textOverlap';
import { prepareCluster, sourceMemberKey } from '../vacancyDeduplicator';
import { notClosed } from '../closedCards';

const CLUSTER_PREFIX = 'cluster-';
/**
 * У одной работы не ниже 0,86. Пары с 0,4–0,8 — разные обязанности с общим хвостом компании
 * («Education… Skills…»), поэтому порог у верхнего края: лишняя карточка дешевле потерянной.
 */
const SAME_PAGE_OVERLAP = 0.85;

export interface MergeCard {
  readonly id: string;
  readonly json: string;
  readonly cluster: VacancyCluster;
  /** Номера вакансий узла, открытые сейчас: и строка индекса, и сама запись. */
  readonly numbers: ReadonlySet<string>;
}

export interface MergePair {
  readonly gone: MergeCard;
  readonly main: MergeCard;
}

export interface MergePlan {
  readonly cards: number;
  readonly openPages: number;
  readonly pairs: readonly MergePair[];
  readonly skipped: {
    /** На карточку ссылается что-то у людей. */
    readonly people: number;
    /** В карточке есть источник не этого узла. */
    readonly foreign: number;
    /** Подходящая главная есть, но её страница закрыта. */
    readonly mainClosed: number;
    /** Главная показывает другую работу с тем же названием, или сравнить тексты нельзя. */
    readonly otherWork: number;
  };
}

/** Под какими id вакансии карточка может стоять у людей. */
function vacancyIdsOf(cluster: VacancyCluster): string[] {
  const founder = cluster.id.startsWith(CLUSTER_PREFIX)
    ? cluster.id.slice(CLUSTER_PREFIX.length)
    : cluster.id;
  return [founder, ...cluster.sources.flatMap((source) => sourceMemberKey(source) ?? [])];
}

function inSelections(db: DatabaseSync, ids: readonly string[], now: number): string[] {
  if (!tableExists(db, 'selection_liveness')) return [];
  return (
    db
      .prepare(
        `SELECT vacancy_id AS id FROM selection_liveness
          WHERE vacancy_id IN (SELECT value FROM json_each(?)) AND requested_ms >= ?`,
      )
      .all(JSON.stringify(ids), now - LIVENESS_REQUEST_TTL_MS) as { id: string }[]
  ).map((row) => row.id);
}

/**
 * Карточки, на которые ссылаются люди: отклики и сохранённые, пропуски, очереди откликов,
 * контакты, черновики и открытые за две недели подборки. Их проба не трогает.
 */
export function heldByPeople(
  db: DatabaseSync,
  clusters: readonly VacancyCluster[],
  now: number,
): ReadonlySet<string> {
  const idsByCluster = clusters.map((cluster) => [cluster.id, vacancyIdsOf(cluster)] as const);
  const ids = [...new Set(idsByCluster.flatMap(([, vacancyIds]) => vacancyIds))];
  const held = new Set([...directlyReferenced(db, ids), ...inSelections(db, ids, now)]);
  return new Set(
    idsByCluster.filter(([, own]) => own.some((id) => held.has(id))).map(([id]) => id),
  );
}

/** Страница открыта по тому же правилу, что и публичный каталог. */
export function hasOpenPage(db: DatabaseSync, clusterId: string): boolean {
  return (
    db
      .prepare(`SELECT 1 FROM catalog_entries WHERE cluster_id = ? AND ${publicCatalogEntrySql()}`)
      .get(clusterId) !== undefined
  );
}

/**
 * Живые номера узла среди источников карточки: открытая строка индекса и сама запись. Запрос
 * готовится один раз на проход: на 630 карточках подготовка заново занимала треть плана.
 */
export function liveNumbersReader(
  db: DatabaseSync,
  node: string,
): (cluster: VacancyCluster) => ReadonlySet<string> {
  const live = db.prepare(
    `SELECT 1 FROM vacancy_pool_index i WHERE i.id = ? AND i.expired = 0 AND i.is_active = 1
        AND EXISTS (SELECT 1 FROM vacancy_pool p WHERE p.id = i.id)`,
  );
  return (cluster) =>
    new Set(
      cluster.sources.flatMap((source) => {
        const key = sourceMemberKey(source);
        if (!key || !source.externalId || oracleNodeOf(source.sourceId) !== node) return [];
        return live.get(key) ? [source.externalId] : [];
      }),
    );
}

const hasForeignSource = (cluster: VacancyCluster, node: string): boolean =>
  cluster.sources.some((source) => oracleNodeOf(source.sourceId) !== node);

function cardsOfNode(db: DatabaseSync, node: string): MergeCard[] {
  const boards = (
    db
      .prepare(
        `SELECT source_id AS id FROM vacancy_source_state
          WHERE (source_id >= 'ats-oracle-' AND source_id < 'ats-oracle.')
             OR (source_id >= 'src-fh-oracle-' AND source_id < 'src-fh-oracle.')`,
      )
      .all() as { id: string }[]
  ).filter((row) => oracleNodeOf(row.id) === node);
  const clusterIds = db.prepare(
    `SELECT DISTINCT k.cluster_id AS id FROM vacancy_pool_index i
       CROSS JOIN vacancy_cluster_keys k ON k.kind = 'member' AND k.key = i.id
      WHERE i.source_id = ? AND i.expired = 0 AND ${notClosed('k.cluster_id')}`,
  );
  const ids = new Set(
    boards.flatMap((board) => (clusterIds.all(board.id) as { id: string }[]).map((row) => row.id)),
  );
  const read = db.prepare('SELECT cluster_json AS json FROM vacancy_clusters WHERE id = ?');
  const liveNumbers = liveNumbersReader(db, node);
  return [...ids].flatMap((id) => {
    const row = read.get(id) as { json: string } | undefined;
    if (!row) return [];
    const cluster = JSON.parse(row.json) as VacancyCluster;
    const numbers = liveNumbers(cluster);
    return numbers.size > 0 ? [{ id, json: row.json, cluster, numbers }] : [];
  });
}

const isSubset = (part: ReadonlySet<string>, whole: ReadonlySet<string>): boolean =>
  [...part].every((number) => whole.has(number));

/** Уходящая ничего не добавляет к главной: то же название и компания, все её номера уже там. */
export function isCoveredBy(
  gone: Pick<MergeCard, 'cluster' | 'numbers'>,
  main: Pick<MergeCard, 'cluster' | 'numbers'>,
): boolean {
  if (gone.numbers.size === 0 || !isSubset(gone.numbers, main.numbers)) return false;
  const a = prepareCluster(gone.cluster);
  const b = prepareCluster(main.cluster);
  return a.normalizedTitle === b.normalizedTitle && a.company === b.company;
}

const numberOf = (recordId: string): string => recordId.slice(recordId.lastIndexOf(':') + 1);

/**
 * Обе страницы об одной работе: один номер узла или один по сути текст. Город не разводит (B873).
 * Разобранные тексты помнятся на время прохода.
 */
export function sameWorkReader(
  db: DatabaseSync,
): (a: VacancyCluster, b: VacancyCluster) => boolean {
  registerPoolText(db);
  const read = db.prepare(`SELECT ${poolPayload()} AS payload FROM vacancy_pool WHERE id = ?`);
  const known = new Map<string, TextTriples>();
  const triplesOf = (id: string): TextTriples => {
    if (known.has(id)) return known.get(id);
    const row = read.get(id) as { payload: string } | undefined;
    const triples = triplesOfRecord(row && (JSON.parse(row.payload) as UnifiedVacancy));
    known.set(id, triples);
    return triples;
  };
  return (a, b) => {
    const [one, other] = [textRecordIdOf(a), textRecordIdOf(b)];
    if (numberOf(one) === numberOf(other)) return true;
    // Равные названия проверяет `isCoveredBy`: здесь это и есть суть.
    const work = (cluster: VacancyCluster, id: string) => ({
      core: prepareCluster(cluster).normalizedTitle,
      triples: () => triplesOf(id),
    });
    return compareWork(work(a, one), work(b, other), SAME_PAGE_OVERLAP) === 'same';
  };
}

/**
 * Главная остаётся главной до конца плана, уходящая в список главных не попадает, поэтому
 * цепочек переходов план не даёт. Порядок: больше номеров, затем карточка, которую держат люди,
 * затем открытая страница, затем id, чтобы два прохода выбрали одно и то же.
 */
export function planCardMerge(db: DatabaseSync, node: string, now: number): MergePlan {
  const all = cardsOfNode(db, node);
  const people = heldByPeople(
    db,
    all.map((card) => card.cluster),
    now,
  );
  const open = new Set(all.filter((card) => hasOpenPage(db, card.id)).map((card) => card.id));
  const rank = (card: MergeCard) => (people.has(card.id) ? 2 : 0) + (open.has(card.id) ? 1 : 0);
  const ordered = [...all].sort(
    (a, b) => b.numbers.size - a.numbers.size || rank(b) - rank(a) || (a.id < b.id ? -1 : 1),
  );
  const showsSameWork = sameWorkReader(db);
  const kept = new Map<string, MergeCard[]>();
  const pairs: MergePair[] = [];
  const skipped = { people: 0, foreign: 0, mainClosed: 0, otherWork: 0 };
  for (const card of ordered) {
    if (hasForeignSource(card.cluster, node)) {
      skipped.foreign += 1;
      continue;
    }
    const [anyNumber] = card.numbers;
    const covering = (kept.get(anyNumber!) ?? []).filter((main) => isCoveredBy(card, main));
    const opened = covering.filter((candidate) => open.has(candidate.id));
    const main = opened.find((candidate) => showsSameWork(card.cluster, candidate.cluster));
    if (main && !people.has(card.id)) {
      pairs.push({ gone: card, main });
      continue;
    }
    if (main) skipped.people += 1;
    else if (opened.length > 0) skipped.otherWork += 1;
    else if (covering.length > 0) skipped.mainClosed += 1;
    for (const number of card.numbers) kept.set(number, [...(kept.get(number) ?? []), card]);
  }
  return { cards: all.length, openPages: open.size, pairs, skipped };
}
