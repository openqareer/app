/**
 * B973: карточка теряет только лишний источник. Название, компания, адрес и страница остаются, поэтому
 * переписывается не вся карточка, а то, что от источников зависит. По записанной разнице прежняя
 * карточка собирается обратно байт в байт; если не собирается, карточку не трогаем.
 */
import { createHash } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { VacancyCluster } from '../../domain/unifiedVacancy';
import { withRemainingSources } from '../clusterExpiry';
import { catalogEntryRowOfCluster } from '../vacancyCatalogProjection';
import { clusterKeys, serializeRepresentative, sourceMemberKey } from '../vacancyDeduplicator';

type Source = VacancyCluster['sources'][number];
type Key = readonly [kind: string, key: string];
type Page = readonly [count: number, url: string, name: string | null];

export interface CardChange {
  readonly cardId: string;
  /** Отпечаток карточки после уборки: пока он тот же, прежняя возвращается точно. */
  readonly after: string;
  readonly removed: readonly (readonly [index: number, source: Source])[];
  readonly count: number;
  readonly primaryUrl: string | null;
  readonly representative: string | null;
  readonly dropKeys: readonly Key[];
  readonly addKeys: readonly Key[];
  readonly page: Page | null;
}

export interface CardRewrite {
  readonly change: CardChange;
  readonly json: string;
  readonly cluster: VacancyCluster;
  readonly page: Page | null;
}

export type CardRefusal = 'sources' | 'address' | 'rebuild';

interface StoredCard {
  readonly json: string;
  readonly representative: string | null;
}

const hashOf = (json: string): string =>
  createHash('sha256').update(json).digest('hex').slice(0, 24);
const keyText = ([kind, key]: Key): string => `${kind}\n${key}`;

export function storedCard(db: DatabaseSync, cardId: string): StoredCard | undefined {
  return db
    .prepare('SELECT cluster_json AS json, representative FROM vacancy_clusters WHERE id = ?')
    .get(cardId) as StoredCard | undefined;
}

const storedKeys = (db: DatabaseSync, cardId: string): Key[] =>
  (
    db
      .prepare('SELECT kind, key FROM vacancy_cluster_keys WHERE cluster_id = ? ORDER BY kind, key')
      .all(cardId) as { kind: string; key: string }[]
  ).map(({ kind, key }) => [kind, key]);

const keysOf = (cluster: VacancyCluster): Key[] =>
  clusterKeys(cluster).map(({ kind, key }) => [kind, key]);

const without = (list: readonly Key[], other: readonly Key[]): Key[] => {
  const known = new Set(other.map(keyText));
  return list.filter((key) => !known.has(keyText(key)));
};

/** Прежняя карточка из нынешней: источники на свои места, счётчик и ссылка прежние. */
function rebuilt(cluster: VacancyCluster, change: CardChange): VacancyCluster {
  const sources = [...cluster.sources];
  for (const [index, source] of change.removed) sources.splice(index, 0, source);
  return {
    ...cluster,
    sources,
    vacanciesCount: change.count,
    ...(change.primaryUrl === null ? {} : { primaryUrl: change.primaryUrl }),
  };
}

function pageOf(db: DatabaseSync, cardId: string) {
  return db
    .prepare(
      `SELECT entry_key AS key, path, source_count AS count, source_url AS url, source_name AS name
         FROM catalog_entries WHERE cluster_id = ?`,
    )
    .get(cardId) as
    { key: string; path: string; count: number; url: string; name: string | null } | undefined;
}

/** Что станет с карточкой без этих строк; отказ, если хоть что-то кроме источников изменилось бы. */
export function rewriteWithout(
  db: DatabaseSync,
  cardId: string,
  extras: ReadonlySet<string>,
): CardRewrite | CardRefusal {
  const stored = storedCard(db, cardId);
  if (!stored) return 'sources';
  const before = JSON.parse(stored.json) as VacancyCluster;
  const isExtra = (source: Source) => extras.has(sourceMemberKey(source) ?? '');
  const removed = before.sources.flatMap((source, index) =>
    isExtra(source) ? [[index, source] as const] : [],
  );
  const remaining = before.sources.filter((source) => !isExtra(source));
  if (removed.length !== extras.size || remaining.length === 0) return 'sources';
  const json = JSON.stringify(withRemainingSources(before, remaining));
  const cluster = JSON.parse(json) as VacancyCluster;
  const page = pageOf(db, cardId);
  const entry = page && catalogEntryRowOfCluster(cluster);
  if (page && (entry?.key !== page.key || entry.path !== page.path)) return 'address';
  const keys = storedKeys(db, cardId);
  const next = keysOf(cluster);
  const gone = without(keysOf(before), next);
  const goneKeys = new Set(gone.map(keyText));
  const change: CardChange = {
    cardId,
    after: hashOf(json),
    removed,
    count: before.vacanciesCount,
    primaryUrl: before.primaryUrl ?? null,
    representative: stored.representative,
    dropKeys: keys.filter((key) => goneKeys.has(keyText(key))),
    addKeys: without(next, keys),
    page: page ? [page.count, page.url, page.name] : null,
  };
  if (JSON.stringify(rebuilt(cluster, change)) !== stored.json) return 'rebuild';
  return {
    change,
    json,
    cluster,
    page: entry ? [entry.sourceCount, entry.sourceUrl, entry.sourceName ?? null] : null,
  };
}

function writeCard(
  db: DatabaseSync,
  cardId: string,
  card: { json: string; count: number; representative: string | null; page: Page | null },
): void {
  db.prepare(
    `UPDATE vacancy_clusters SET cluster_json = ?, items_count = ?, representative = ? WHERE id = ?`,
  ).run(card.json, card.count, card.representative, cardId);
  if (card.page) {
    db.prepare(
      `UPDATE catalog_entries SET source_count = ?, source_url = ?, source_name = ?
        WHERE cluster_id = ?`,
    ).run(...card.page, cardId);
  }
}

function moveKeys(
  db: DatabaseSync,
  cardId: string,
  { drop, add }: { drop: readonly Key[]; add: readonly Key[] },
): void {
  const remove = db.prepare(
    'DELETE FROM vacancy_cluster_keys WHERE kind = ? AND key = ? AND cluster_id = ?',
  );
  const insert = db.prepare(
    'INSERT OR IGNORE INTO vacancy_cluster_keys (kind, key, cluster_id) VALUES (?, ?, ?)',
  );
  for (const [kind, key] of drop) remove.run(kind, key, cardId);
  for (const [kind, key] of add) insert.run(kind, key, cardId);
}

export function applyRewrite(db: DatabaseSync, { change, json, cluster, page }: CardRewrite): void {
  const { cardId, dropKeys, addKeys } = change;
  moveKeys(db, cardId, { drop: dropKeys, add: addKeys });
  writeCard(db, cardId, {
    json,
    count: cluster.vacanciesCount,
    representative: serializeRepresentative(cluster),
    page,
  });
}

/** Карточку с тех пор меняли: новое остаётся, возвращаются только источники вернувшихся строк. */
function addSources(
  db: DatabaseSync,
  current: VacancyCluster,
  sources: readonly Source[],
): boolean {
  const known = new Set(current.sources.map((source) => sourceMemberKey(source)));
  const back = sources.filter((source) => !known.has(sourceMemberKey(source)));
  if (back.length === 0) return false;
  const cluster: VacancyCluster = {
    ...current,
    sources: [...current.sources, ...back],
    vacanciesCount: current.vacanciesCount + back.length,
  };
  moveKeys(db, cluster.id, { drop: [], add: keysOf(cluster) });
  const entry = pageOf(db, cluster.id) && catalogEntryRowOfCluster(cluster);
  writeCard(db, cluster.id, {
    json: JSON.stringify(cluster),
    count: cluster.vacanciesCount,
    representative: serializeRepresentative(cluster),
    page: entry ? [entry.sourceCount, entry.sourceUrl, entry.sourceName ?? null] : null,
  });
  return true;
}

export type CardReturn = 'exact' | 'added' | 'noCard';

/** Без карточки вернувшиеся строки сведёт догон `unclustered_catch_up`. */
export function returnCard(
  db: DatabaseSync,
  change: CardChange,
  returned: ReadonlySet<string>,
): CardReturn {
  const stored = storedCard(db, change.cardId);
  if (!stored) return 'noCard';
  const current = JSON.parse(stored.json) as VacancyCluster;
  if (hashOf(stored.json) === change.after && returned.size === change.removed.length) {
    moveKeys(db, change.cardId, { drop: change.addKeys, add: change.dropKeys });
    writeCard(db, change.cardId, {
      json: JSON.stringify(rebuilt(current, change)),
      count: change.count,
      representative: change.representative,
      page: change.page,
    });
    return 'exact';
  }
  if (current.status === 'archived') return 'noCard';
  addSources(
    db,
    current,
    change.removed
      .map(([, source]) => source)
      .filter((source) => returned.has(sourceMemberKey(source) ?? '')),
  );
  return 'added';
}
