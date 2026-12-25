import type { DatabaseSync } from 'node:sqlite';
import type { VacancyCluster } from '../../domain/unifiedVacancy';
import { writeCatalogEntry } from '../catalogEntryWriter';
import { expireClusterSources, withRemainingSources } from '../clusterExpiry';
import { tableExists } from '../clusterSplit';
import { restoreRows, type Row } from '../clusterSplitJournal';
import { prepareSplitWriters, writeRow, type SplitWriters } from '../clusterSplitWrite';
import { sourceMemberKey } from '../vacancyDeduplicator';
import {
  ensureCardMergeJournal,
  restoreCard,
  type CardRows,
  type MergeJournalRow,
} from './cardMergeJournal';
import { CARD_MERGE_BUDGET_MS, CARD_MERGE_PER_STEP } from './cardMergeStep';

const storedCluster = (rows: CardRows): VacancyCluster =>
  JSON.parse(String(rows.vacancy_clusters![0]!.cluster_json)) as VacancyCluster;

const keysOf = (cluster: VacancyCluster): Set<string> =>
  new Set(cluster.sources.flatMap((source) => sourceMemberKey(source) ?? []));

function rewrite(writers: SplitWriters, cluster: VacancyCluster): void {
  writers.db.prepare('DELETE FROM vacancy_cluster_keys WHERE cluster_id = ?').run(cluster.id);
  writeRow(writers, cluster);
  writeCatalogEntry(cluster, writers.catalog);
}

const currentJson = (db: DatabaseSync, id: string): string | undefined =>
  (
    db.prepare('SELECT cluster_json AS json FROM vacancy_clusters WHERE id = ?').get(id) as
      { json: string } | undefined
  )?.json;

/**
 * Главная после опроса сохраняет новое и отдаёт только то, что пришло от ушедшей. Свои вакансии
 * главной закрылись, и остались одни принятые: она закрыта, а не держит чужие.
 */
function giveBackSources(
  writers: SplitWriters,
  entry: MergeJournalRow,
  current: VacancyCluster,
): void {
  const original = storedCluster(JSON.parse(entry.main_rows_json) as CardRows);
  const before = keysOf(original);
  const after = keysOf(JSON.parse(entry.main_after_json) as VacancyCluster);
  const remaining = current.sources.filter((source) => {
    const key = sourceMemberKey(source) ?? '';
    return before.has(key) || !after.has(key);
  });
  rewrite(
    writers,
    remaining.length > 0
      ? withRemainingSources(current, remaining)
      : { ...original, status: 'archived' },
  );
}

/** Источники, обновлённые опросом у главной, свежее журнала; снятые за это время не оживают. */
function refreshGone(
  writers: SplitWriters,
  gone: VacancyCluster,
  main: VacancyCluster | undefined,
): void {
  const latest = new Map(main?.sources.map((source) => [sourceMemberKey(source), source]));
  const fresh = {
    ...gone,
    sources: gone.sources.map((source) => latest.get(sourceMemberKey(source)) ?? source),
  };
  const open = writers.db.prepare('SELECT 1 FROM vacancy_pool_index WHERE id = ? AND expired = 0');
  rewrite(
    writers,
    expireClusterSources(fresh, new Set([...keysOf(fresh)].filter((key) => !open.get(key)))),
  );
}

/**
 * B959: главной нет, а её вакансии держит другая карточка: главную поглотило обычное сведение.
 * Вернуть ушедшую значило бы завести второй экземпляр тех же вакансий.
 */
function absorberOf(db: DatabaseSync, entry: MergeJournalRow): string | undefined {
  if (currentJson(db, entry.main_card) || currentJson(db, entry.gone_card)) return undefined;
  const holder = db.prepare(
    `SELECT k.cluster_id AS id FROM vacancy_cluster_keys k
       JOIN vacancy_clusters c ON c.id = k.cluster_id
      WHERE k.kind = 'member' AND k.key = ? ORDER BY 1 LIMIT 1`,
  );
  for (const key of keysOf(JSON.parse(entry.main_after_json) as VacancyCluster)) {
    const row = holder.get(key) as { id: string } | undefined;
    if (row) return row.id;
  }
  return undefined;
}

/** `false`: главная поглощена, запись только помечена. */
function revertEntry(writers: SplitWriters, entry: MergeJournalRow): boolean {
  const { db } = writers;
  const absorber = absorberOf(db, entry);
  if (absorber) {
    db.prepare('UPDATE card_merge_journal SET absorbed_by = ? WHERE id = ?').run(
      absorber,
      entry.id,
    );
    return false;
  }
  const goneRows = JSON.parse(entry.gone_rows_json) as CardRows;
  // Переход снимается до страницы: пока он есть, адрес считается отданным другой карточке.
  for (const page of goneRows.catalog_entries ?? []) {
    db.prepare('DELETE FROM vacancy_catalog_redirects WHERE old_key = ? AND step_id = ?').run(
      page.entry_key!,
      entry.step_id,
    );
  }
  const moved = JSON.parse(entry.moved_redirects_json) as Row[];
  for (const redirect of moved) {
    db.prepare('DELETE FROM vacancy_catalog_redirects WHERE old_key = ?').run(redirect.old_key!);
  }
  restoreRows(db, 'vacancy_catalog_redirects', moved);
  const mainJson = currentJson(db, entry.main_card);
  const goneJson = currentJson(db, entry.gone_card);
  if (goneJson) {
    // Вакансия вернулась и завела карточку заново: она свежее журнала, ей нужен только адрес.
    rewrite(writers, JSON.parse(goneJson) as VacancyCluster);
  } else {
    restoreCard(db, entry.gone_card, goneRows);
  }
  if (mainJson === entry.main_after_json) {
    // Главную никто не менял: строка в строку.
    restoreCard(db, entry.main_card, JSON.parse(entry.main_rows_json) as CardRows);
  } else {
    const main = mainJson ? (JSON.parse(mainJson) as VacancyCluster) : undefined;
    if (main) giveBackSources(writers, entry, main);
    if (!goneJson) refreshGone(writers, storedCluster(goneRows), main);
  }
  db.prepare('DELETE FROM card_merge_journal WHERE id = ?').run(entry.id);
  return true;
}

export interface CardMergeRevertResult {
  readonly restored: number;
  /** Главную поглотило обычное сведение: карточки оставлены склеенными. */
  readonly absorbed: number;
  readonly left: number;
}

/** Одна часть отката, от последней склейки к первой: главная проходит те же состояния обратно. */
export function revertCardMergeStep(
  db: DatabaseSync,
  options: { readonly now?: number; readonly maxCards?: number; readonly budgetMs?: number } = {},
): CardMergeRevertResult {
  if (!tableExists(db, 'card_merge_journal')) return { restored: 0, absorbed: 0, left: 0 };
  ensureCardMergeJournal(db);
  const writers = prepareSplitWriters(db, options.now ?? Date.now());
  const last = db.prepare(
    'SELECT * FROM card_merge_journal WHERE absorbed_by IS NULL ORDER BY id DESC LIMIT 1',
  );
  const startedAt = performance.now();
  let restored = 0;
  let absorbed = 0;
  db.exec('BEGIN IMMEDIATE');
  try {
    while (
      restored + absorbed < (options.maxCards ?? CARD_MERGE_PER_STEP) &&
      performance.now() - startedAt <= (options.budgetMs ?? CARD_MERGE_BUDGET_MS)
    ) {
      const entry = last.get() as unknown as MergeJournalRow | undefined;
      if (!entry) break;
      if (revertEntry(writers, entry)) restored += 1;
      else absorbed += 1;
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  const { left } = db
    .prepare('SELECT count(*) AS left FROM card_merge_journal WHERE absorbed_by IS NULL')
    .get() as {
    left: number;
  };
  return { restored, absorbed, left };
}
