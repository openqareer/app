import type { DatabaseSync } from 'node:sqlite';
import type { VacancyCluster } from '../../domain/unifiedVacancy';
import { withRemainingSources } from '../clusterExpiry';
import { matchField, matchSource } from '../matchRowTable';
import { sourceMemberKey } from '../vacancyDeduplicator';
import type { ForeignSource } from './foreignSourceList';
import { notClosed } from '../closedCards';

/**
 * `renamed` имя берётся у хозяина, `kept` имя уже верное; `waiting` у хозяина нет того же
 * открытого объявления, `mixed` в карточке есть вакансия другой компании. Последние две шаг не
 * трогает.
 */
export type CardVerdict = 'renamed' | 'kept' | 'waiting' | 'mixed';

export interface CardPlan {
  readonly verdict: CardVerdict;
  readonly cluster: VacancyCluster;
  /** Что станет карточкой; только у `renamed` и `kept`. */
  readonly after?: VacancyCluster;
  /** Открытые записи чужих источников в этой карточке. */
  readonly rowIds: readonly string[];
}

export interface ForeignPlan {
  readonly rows: number;
  readonly cards: readonly string[];
  /** Записи без карточки, чьё объявление открыто у хозяина: их снятие ничего не прячет. */
  readonly looseCovered: readonly string[];
  readonly looseWaiting: number;
}

export function clusterOf(db: DatabaseSync, id: string): VacancyCluster | undefined {
  const row = db
    .prepare('SELECT cluster_json AS json FROM vacancy_clusters WHERE id = ?')
    .get(id) as { json: string } | undefined;
  return row && (JSON.parse(row.json) as VacancyCluster);
}

function openRows(db: DatabaseSync, sourceId: string): string[] {
  const rows = db
    .prepare('SELECT id FROM vacancy_pool_index WHERE source_id = ? AND expired = 0 ORDER BY id')
    .all(sourceId) as { id: string }[];
  return rows.map((row) => row.id);
}

/** Номер объявления на площадке: один и тот же у всех, кто читает её сайт или доску. */
function adNumber(id: string): string | undefined {
  return /[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|\d{8,}/u.exec(id)?.[0];
}

export function planForeignSources(db: DatabaseSync, list: readonly ForeignSource[]): ForeignPlan {
  const cardOf = db.prepare(
    `SELECT cluster_id AS id FROM vacancy_cluster_keys k
      WHERE kind = 'member' AND key = ? AND ${notClosed('k.cluster_id')}`,
  );
  const cards = new Set<string>();
  const looseCovered: string[] = [];
  let rows = 0;
  let looseWaiting = 0;
  for (const { sourceId, owner } of list) {
    const open = openRows(db, sourceId);
    rows += open.length;
    const ownerAds = new Set(owner.sources.flatMap((id) => openRows(db, id)).map(adNumber));
    for (const id of open) {
      const found = cardOf.all(id) as { id: string }[];
      for (const card of found) cards.add(card.id);
      if (found.length > 0) continue;
      const ad = adNumber(id);
      if (ad && ownerAds.has(ad)) looseCovered.push(id);
      else looseWaiting += 1;
    }
  }
  return { rows, cards: [...cards].sort(), looseCovered, looseWaiting };
}

/**
 * Объявление открыто у хозяина: запись видна в последнем успешном чтении его источника. Открытая
 * запись источника, который не читается, этого не доказывает (сверка с площадками 25.12: 72 из 72).
 */
const SEEN_SQL = `SELECT 1 FROM vacancy_pool_index i JOIN vacancy_source_state s
    ON s.source_id = i.source_id
  WHERE i.id = ? AND i.expired = 0 AND s.last_status = 'healthy'
    AND i.observed_ms >= CAST(strftime('%s', s.last_sync_at) AS INTEGER) * 1000`;

const COMPANY_SQL = `SELECT ${matchField(matchSource('v.id'), 'company')} AS company
  FROM (SELECT ? AS id) v`;

export function judgeCard(
  db: DatabaseSync,
  cardId: string,
  list: readonly ForeignSource[],
): CardPlan | undefined {
  const cluster = clusterOf(db, cardId);
  if (!cluster) return undefined;
  const foreign = new Map(list.map((entry) => [entry.sourceId, entry]));
  const wrongNames = new Set(list.map((entry) => entry.wrongName));
  const isOpen = db.prepare('SELECT 1 FROM vacancy_pool_index WHERE id = ? AND expired = 0');
  const keyOf = (source: VacancyCluster['sources'][number]) => sourceMemberKey(source) ?? '';
  const leaving = cluster.sources.filter((source) => foreign.has(source.sourceId));
  const staying = cluster.sources.filter((source) => !foreign.has(source.sourceId));
  const owners = new Set(leaving.map((source) => foreign.get(source.sourceId)!.owner));
  const rowIds = [...new Set(leaving.map(keyOf))].filter((id) => isOpen.get(id));
  const alive = staying.filter((source) => isOpen.get(keyOf(source)));
  const seen = db.prepare(SEEN_SQL);
  const ads = new Set(leaving.map((source) => adNumber(keyOf(source))));
  const ownSources = new Set([...owners].flatMap(({ sources }) => sources));
  const confirmed = alive.some((source) => {
    const ad = adNumber(keyOf(source));
    return ownSources.has(source.sourceId) && ad && ads.has(ad) && seen.get(keyOf(source));
  });
  const wrong = wrongNames.has(cluster.canonicalCompany);
  const companyOf = db.prepare(COMPANY_SQL);
  // Карточка с чужим именем и посторонней записью может принадлежать тёзке (Ascend Corporation).
  const foreignToOwner = staying.some((source) => {
    if (ownSources.has(source.sourceId)) return false;
    const { company } = companyOf.get(keyOf(source)) as { company: string | null };
    return wrong || wrongNames.has(company ?? '');
  });
  if (leaving.length === 0 || alive.length === 0) return { verdict: 'waiting', cluster, rowIds };
  if (owners.size > 1 || foreignToOwner) return { verdict: 'mixed', cluster, rowIds };
  if (wrong && !confirmed) return { verdict: 'waiting', cluster, rowIds };
  const rest = withRemainingSources(cluster, staying);
  return wrong
    ? {
        verdict: 'renamed',
        cluster,
        rowIds,
        after: { ...rest, canonicalCompany: [...owners][0]!.name },
      }
    : { verdict: 'kept', cluster, rowIds, after: rest };
}
