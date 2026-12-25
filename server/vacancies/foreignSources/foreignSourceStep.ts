import type { DatabaseSync } from 'node:sqlite';
import type { VacancyCluster } from '../../domain/unifiedVacancy';
import { setField } from '../../companyDirectory/curation/companyFields';
import { writeCatalogEntry } from '../catalogEntryWriter';
import { prepareSplitWriters, writeRow, type SplitWriters } from '../clusterSplitWrite';
import type { ForeignSource } from './foreignSourceList';
import { FOREIGN_JOURNAL_TABLE, journal, journaledCompanies } from './foreignSourceJournal';
import {
  judgeCard,
  planForeignSources,
  type CardPlan,
  type CardVerdict,
} from './foreignSourcePlan';

/** Карточек за одну транзакцию записи и её время: как у разбиения (B752). */
export const FOREIGN_CARDS_PER_STEP = 20;
export const FOREIGN_BUDGET_MS = 350;
export const FOREIGN_ACTOR = { id: 'b907', name: 'B907: сайт другой компании' } as const;

export interface ForeignCount extends Record<CardVerdict, number> {
  readonly rows: number;
  readonly cards: number;
  readonly looseCovered: number;
  readonly looseWaiting: number;
  readonly planMs: number;
}

export function countForeignSources(
  db: DatabaseSync,
  list: readonly ForeignSource[],
): ForeignCount {
  const startedAt = performance.now();
  const plan = planForeignSources(db, list);
  const tally: Record<CardVerdict, number> = { renamed: 0, kept: 0, waiting: 0, mixed: 0 };
  for (const id of plan.cards) {
    const card = judgeCard(db, id, list);
    if (card) tally[card.verdict] += 1;
  }
  return {
    ...tally,
    rows: plan.rows,
    cards: plan.cards.length,
    looseCovered: plan.looseCovered.length,
    looseWaiting: plan.looseWaiting,
    planMs: Math.round(performance.now() - startedAt),
  };
}

export function rewriteCard(writers: SplitWriters, cluster: VacancyCluster): void {
  writers.db.prepare('DELETE FROM vacancy_cluster_keys WHERE cluster_id = ?').run(cluster.id);
  writeRow(writers, cluster);
  writeCatalogEntry(cluster, writers.catalog);
}

/** Источник больше не читается, сайт в справочнике закреплён пустым. Прежнее лежит в журнале. */
function closeCompany(db: DatabaseSync, entry: ForeignSource, now: number): void {
  const before = db
    .prepare('SELECT polled, actor, updated_at FROM vacancy_source_switch WHERE source_id = ?')
    .get(entry.sourceId);
  const known = db
    .prepare('SELECT 1 FROM company_directory WHERE company_key = ?')
    .get(entry.companyKey);
  const edits = known
    ? (['website_url', 'careers_url'] as const).flatMap(
        (column) => setField(db, entry.companyKey, column, null, FOREIGN_ACTOR, now)?.editId ?? [],
      )
    : [];
  db.prepare(
    `INSERT INTO vacancy_source_switch (source_id, polled, actor, updated_at) VALUES (?, 0, ?, ?)
     ON CONFLICT(source_id) DO UPDATE SET polled = 0, actor = excluded.actor,
       updated_at = excluded.updated_at`,
  ).run(entry.sourceId, FOREIGN_ACTOR.name, now);
  journal(
    db,
    'company',
    entry.companyKey,
    { sourceId: entry.sourceId, switch: before, edits },
    now,
  );
}

/**
 * Запись снимается и помечается скрытой: повторное чтение её не откроет, а откат найдёт. Чистка
 * её не берёт, пока источник выключен: ей нужно успешное чтение после снятия.
 */
function hideRows(
  db: DatabaseSync,
  ids: readonly string[],
  list: readonly ForeignSource[],
  now: number,
): void {
  const at = new Date(now).toISOString();
  const statements = [
    'UPDATE vacancy_pool SET expired_at = ? WHERE id = ? AND expired_at IS NULL',
    'UPDATE vacancy_pool_index SET expired = 1 WHERE id = ? AND expired = 0',
    'DELETE FROM vacancy_text_need WHERE id = ?',
    `INSERT OR REPLACE INTO vacancy_hidden (vacancy_id, company_key, source_id, hidden_at)
     VALUES (?, ?, ?, ?)`,
  ].map((sql) => db.prepare(sql));
  for (const id of ids) {
    const entry = list.find(({ sourceId }) => id.startsWith(`${sourceId}:`))!;
    statements[0]!.run(at, id);
    statements[1]!.run(id);
    statements[2]!.run(id);
    statements[3]!.run(id, entry.companyKey, entry.sourceId, now);
  }
}

function writeCard(writers: SplitWriters, card: CardPlan, list: readonly ForeignSource[]): void {
  const { db, now } = writers;
  const { cluster, after, rowIds } = card;
  if (!after) return;
  const keys = db
    .prepare('SELECT kind, key FROM vacancy_cluster_keys WHERE cluster_id = ?')
    .all(cluster.id);
  hideRows(db, rowIds, list, now);
  rewriteCard(writers, after);
  journal(db, 'card', cluster.id, { before: cluster, after, keys, rowIds }, now);
}

export interface ForeignStepResult {
  readonly closed: number;
  readonly renamed: number;
  readonly kept: number;
  readonly looseHidden: number;
  readonly left: number;
  readonly waiting: number;
  readonly mixed: number;
  readonly writeMs: number;
}

/** Один такт. Каждая карточка разбирается уже под блокировкой записи: опрос мог её обновить. */
export function foreignSourcesStep(
  db: DatabaseSync,
  list: readonly ForeignSource[],
  options: { readonly now?: number; readonly maxCards?: number; readonly budgetMs?: number } = {},
): ForeignStepResult {
  const now = options.now ?? Date.now();
  const maxCards = options.maxCards ?? FOREIGN_CARDS_PER_STEP;
  db.exec(FOREIGN_JOURNAL_TABLE);
  const writers = prepareSplitWriters(db, now);
  const tally = { closed: 0, renamed: 0, kept: 0, looseHidden: 0, left: 0, waiting: 0, mixed: 0 };
  const plan = planForeignSources(db, list);
  // Ждущие карточки идут мимо предела: иначе такт за тактом тратился бы на них.
  const ready: string[] = [];
  for (const id of plan.cards) {
    const card = judgeCard(db, id, list);
    if (card?.after) ready.push(id);
    else if (card) tally[card.verdict] += 1;
  }
  const startedAt = performance.now();
  const full = () =>
    tally.renamed + tally.kept >= maxCards ||
    performance.now() - startedAt > (options.budgetMs ?? FOREIGN_BUDGET_MS);
  db.exec('BEGIN IMMEDIATE');
  try {
    const closed = journaledCompanies(db);
    for (const entry of list.filter(({ companyKey }) => !closed.has(companyKey))) {
      closeCompany(db, entry, now);
      tally.closed += 1;
    }
    for (const id of ready) {
      if (full()) {
        tally.left += 1;
        continue;
      }
      const card = judgeCard(db, id, list);
      if (!card) continue;
      writeCard(writers, card, list);
      tally[card.verdict] += 1;
    }
    if (tally.left === 0 && plan.looseCovered.length > 0) {
      hideRows(db, plan.looseCovered, list, now);
      journal(db, 'loose', '', { rowIds: plan.looseCovered }, now);
      tally.looseHidden = plan.looseCovered.length;
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return { ...tally, writeMs: Math.round(performance.now() - startedAt) };
}
