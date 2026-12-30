import type { DatabaseSync } from 'node:sqlite';
import type { VacancyCluster } from '../../domain/unifiedVacancy';
import { writeCatalogEntry } from '../catalogEntryWriter';
import { prepareSplitWriters, writeRow, type SplitWriters } from '../clusterSplitWrite';
import { absorbCluster } from '../vacancyDeduplicator';
import { CARD_MERGE_JOURNAL_TABLE, removeCard, snapshotCard } from './cardMergeJournal';
import {
  hasOpenPage,
  heldByPeople,
  isCoveredBy,
  liveNumbersReader,
  planCardMerge,
  sameWorkReader,
  type MergePair,
  type MergePlan,
} from './cardMergePlan';

/** Карточек за одну транзакцию записи и её время: как у разбиения (B752). */
export const CARD_MERGE_PER_STEP = 20;
export const CARD_MERGE_BUDGET_MS = 350;
/**
 * План читается в основном потоке: дольше этого такт ничего не пишет. На eijc прод строил его
 * 551–707 мс ещё без сравнения текстов (27.12), при прежних 500 склейка не записала бы ничего.
 */
export const CARD_MERGE_PLAN_LIMIT_MS = 1_500;

export interface CardMergeCount {
  readonly cards: number;
  readonly openPages: number;
  /** Сколько карточек уйдёт и сколько из них оставят переход. */
  readonly toMerge: number;
  readonly redirects: number;
  readonly mains: number;
  readonly skipped: MergePlan['skipped'];
  readonly planMs: number;
}

function timedPlan(db: DatabaseSync, node: string, now: number): MergePlan & { planMs: number } {
  const startedAt = performance.now();
  const plan = planCardMerge(db, node, now);
  return { ...plan, planMs: Math.round(performance.now() - startedAt) };
}

const pageOf = (db: DatabaseSync, clusterId: string) =>
  db
    .prepare("SELECT entry_key, path FROM catalog_entries WHERE cluster_id = ? AND path <> ''")
    .get(clusterId) as { entry_key: string; path: string } | undefined;

export function countCardMerge(db: DatabaseSync, node: string, now = Date.now()): CardMergeCount {
  const plan = timedPlan(db, node, now);
  return {
    cards: plan.cards,
    openPages: plan.openPages,
    toMerge: plan.pairs.length,
    redirects: plan.pairs.filter(({ gone }) => pageOf(db, gone.id)).length,
    mains: new Set(plan.pairs.map(({ main }) => main.id)).size,
    skipped: plan.skipped,
    planMs: plan.planMs,
  };
}

export interface CardMergeStepResult {
  readonly stepId: string;
  readonly planned: number;
  readonly merged: number;
  readonly redirects: number;
  /** Пары, которые с момента плана изменились или оказались нужны людям. */
  readonly refused: number;
  readonly planMs: number;
  readonly writeMs: number;
}

const clusterOf = (db: DatabaseSync, id: string): VacancyCluster | undefined => {
  const row = db
    .prepare('SELECT cluster_json AS json FROM vacancy_clusters WHERE id = ?')
    .get(id) as { json: string } | undefined;
  return row && (JSON.parse(row.json) as VacancyCluster);
};

/** Всё, что решил план, проверяется ещё раз уже под блокировкой записи. */
function recheck(
  db: DatabaseSync,
  pair: MergePair,
  node: string,
  now: number,
): { gone: VacancyCluster; main: VacancyCluster } | undefined {
  const gone = clusterOf(db, pair.gone.id);
  const main = clusterOf(db, pair.main.id);
  // Главную в этом же шаге могла пополнить другая уходящая, поэтому сверяется не строка, а смысл.
  if (!gone || !main || JSON.stringify(gone) !== JSON.stringify(pair.gone.cluster))
    return undefined;
  const liveNumbers = liveNumbersReader(db, node);
  const covered = isCoveredBy(
    { cluster: gone, numbers: liveNumbers(gone) },
    { cluster: main, numbers: liveNumbers(main) },
  );
  if (!covered || !hasOpenPage(db, main.id) || !sameWorkReader(db)(gone, main)) return undefined;
  return heldByPeople(db, [gone], now).size > 0 ? undefined : { gone, main };
}

/** Адрес ушедшей ведёт на главную; переходы, что вели на ушедшую, встают туда же: цепочек нет. */
function moveRedirects(
  { db, now }: SplitWriters,
  goneId: string,
  mainId: string,
  stepId: string,
): { page: boolean; movedJson: string } {
  const page = pageOf(db, goneId);
  const mainKey = pageOf(db, mainId)?.entry_key ?? '';
  const moved = db
    .prepare('SELECT * FROM vacancy_catalog_redirects WHERE new_cluster_id = ?')
    .all(goneId);
  db.prepare(
    'UPDATE vacancy_catalog_redirects SET new_cluster_id = ?, new_key = ? WHERE new_cluster_id = ?',
  ).run(mainId, mainKey, goneId);
  if (page) {
    db.prepare(
      `INSERT INTO vacancy_catalog_redirects
         (old_key, old_path, new_cluster_id, new_key, step_id, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(page.entry_key, page.path, mainId, mainKey, stepId, now);
  }
  return { page: page !== undefined, movedJson: JSON.stringify(moved) };
}

/** Под ключом адреса ушедшей уже записан другой переход: его склейка не перезаписывает. */
function addressTaken(db: DatabaseSync, goneId: string): boolean {
  const page = pageOf(db, goneId);
  return (
    page !== undefined &&
    db.prepare('SELECT 1 FROM vacancy_catalog_redirects WHERE old_key = ?').get(page.entry_key) !==
      undefined
  );
}

function mergePair(
  writers: SplitWriters,
  { gone, main }: { gone: VacancyCluster; main: VacancyCluster },
  step: { readonly id: string; readonly node: string },
): boolean {
  const { db, now } = writers;
  const goneRows = snapshotCard(db, gone.id);
  const mainRows = snapshotCard(db, main.id);
  const merged = structuredClone(main);
  // Источники уходящей становятся участниками главной: следующее сведение найдёт её по ним.
  absorbCluster(merged, gone);
  const { page, movedJson } = moveRedirects(writers, gone.id, main.id, step.id);
  removeCard(db, gone.id);
  writeRow(writers, merged);
  writeCatalogEntry(merged, writers.catalog);
  if (!hasOpenPage(db, main.id)) throw new Error('card_merge: main card lost its page');
  db.prepare(
    `INSERT INTO card_merge_journal (step_id, node, gone_card, main_card, gone_rows_json,
       main_rows_json, main_after_json, moved_redirects_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    step.id,
    step.node,
    gone.id,
    main.id,
    JSON.stringify(goneRows),
    JSON.stringify(mainRows),
    JSON.stringify(merged),
    movedJson,
    now,
  );
  return page;
}

export interface CardMergeStepOptions {
  readonly now?: number;
  readonly maxCards?: number;
  readonly budgetMs?: number;
}

/** Один такт склейки: план чтением, затем короткая транзакция с повторной проверкой каждой пары. */
export function mergeCardsStep(
  db: DatabaseSync,
  node: string,
  options: CardMergeStepOptions = {},
): CardMergeStepResult {
  const now = options.now ?? Date.now();
  const stepId = `card-merge-${now}`;
  const { pairs, planMs } = timedPlan(db, node, now);
  const tally = { merged: 0, redirects: 0, refused: 0 };
  if (planMs > CARD_MERGE_PLAN_LIMIT_MS)
    return { stepId, planned: pairs.length, ...tally, planMs, writeMs: 0 };
  db.exec(CARD_MERGE_JOURNAL_TABLE);
  const writers = prepareSplitWriters(db, now);
  const startedAt = performance.now();
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const pair of pairs) {
      if (tally.merged >= (options.maxCards ?? CARD_MERGE_PER_STEP)) break;
      if (performance.now() - startedAt > (options.budgetMs ?? CARD_MERGE_BUDGET_MS)) break;
      const fresh = addressTaken(db, pair.gone.id) ? undefined : recheck(db, pair, node, now);
      if (!fresh) {
        tally.refused += 1;
        continue;
      }
      if (mergePair(writers, fresh, { id: stepId, node })) tally.redirects += 1;
      tally.merged += 1;
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return {
    stepId,
    planned: pairs.length,
    ...tally,
    planMs,
    writeMs: Math.round(performance.now() - startedAt),
  };
}
