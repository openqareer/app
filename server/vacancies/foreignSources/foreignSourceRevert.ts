import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type { VacancyCluster } from '../../domain/unifiedVacancy';
import { undoFieldEditInTransaction } from '../../companyDirectory/curation/companyFields';
import { tableExists } from '../clusterSplit';
import { prepareSplitWriters, type SplitWriters } from '../clusterSplitWrite';
import { prepareTextNeedReinstate } from '../textNeedQueue';
import { sourceMemberKey } from '../vacancyDeduplicator';
import type { ForeignJournalRow } from './foreignSourceJournal';
import { clusterOf } from './foreignSourcePlan';
import {
  FOREIGN_ACTOR,
  FOREIGN_BUDGET_MS,
  FOREIGN_CARDS_PER_STEP,
  rewriteCard,
} from './foreignSourceStep';

interface CardDetail {
  readonly before: VacancyCluster;
  readonly after: VacancyCluster;
  readonly keys: readonly { readonly kind: string; readonly key: string }[];
  readonly rowIds: readonly string[];
}

interface CompanyDetail {
  readonly sourceId: string;
  readonly switch?: Readonly<Record<string, SQLInputValue>>;
  readonly edits: readonly number[];
}

function showRows(db: DatabaseSync, ids: readonly string[]): void {
  const open = db.prepare('UPDATE vacancy_pool SET expired_at = NULL WHERE id = ?');
  const index = db.prepare('UPDATE vacancy_pool_index SET expired = 0 WHERE id = ?');
  const unhide = db.prepare(`DELETE FROM vacancy_hidden AS h WHERE h.vacancy_id = ? AND NOT EXISTS (
    SELECT 1 FROM company_directory d WHERE d.company_key = h.company_key AND d.status = 'hidden')`);
  const queueText = prepareTextNeedReinstate(db);
  for (const id of ids) {
    // Показ этой записи уже решён в админке: скрытие сняли или скрыли саму компанию.
    if (unhide.run(id).changes === 0) continue;
    open.run(id);
    index.run(id);
    queueText(id);
  }
}

/** Карточка, обновлённая опросом, сохраняет новое; ей возвращаются имя и ушедшие источники. */
function revertCard(writers: SplitWriters, cardId: string, detail: CardDetail): void {
  const { db } = writers;
  showRows(db, detail.rowIds);
  const current = clusterOf(db, cardId);
  // Без карточки записи сведёт следующее чтение возвращённого источника.
  if (!current) return;
  if (JSON.stringify(current) === JSON.stringify(detail.after)) {
    rewriteCard(writers, detail.before);
    db.prepare('DELETE FROM vacancy_cluster_keys WHERE cluster_id = ?').run(cardId);
    for (const { kind, key } of detail.keys) writers.insertKey.run(kind, key, cardId);
    return;
  }
  const held = new Set(current.sources.map(sourceMemberKey));
  const kept = new Set(detail.after.sources.map(sourceMemberKey));
  const back = detail.before.sources.filter((source) => {
    const key = sourceMemberKey(source);
    return !kept.has(key) && !held.has(key);
  });
  rewriteCard(writers, {
    ...current,
    canonicalCompany: detail.before.canonicalCompany,
    sources: [...back, ...current.sources],
    vacanciesCount: current.vacanciesCount + back.length,
  });
}

/** Возвращается только своё: правка сайта или источника, сделанная после шага, остаётся. */
function revertCompany(db: DatabaseSync, detail: CompanyDetail, now: number): void {
  const newer = db.prepare(
    `SELECT 1 FROM company_edit_log mine JOIN company_edit_log later
       ON later.company_key = mine.company_key AND later.field = mine.field
      AND later.edit_id > mine.edit_id AND later.reverted_at IS NULL
     WHERE mine.edit_id = ? LIMIT 1`,
  );
  for (const editId of [...detail.edits].reverse())
    if (!newer.get(editId)) undoFieldEditInTransaction(db, editId, now);
  const ours = db
    .prepare('DELETE FROM vacancy_source_switch WHERE source_id = ? AND actor = ?')
    .run(detail.sourceId, FOREIGN_ACTOR.name).changes;
  if (!detail.switch || ours === 0) return;
  db.prepare(
    'INSERT INTO vacancy_source_switch (source_id, polled, actor, updated_at) VALUES (?, ?, ?, ?)',
  ).run(detail.sourceId, detail.switch.polled!, detail.switch.actor!, detail.switch.updated_at!);
}

function revertEntry(writers: SplitWriters, entry: ForeignJournalRow): void {
  const detail: unknown = JSON.parse(entry.detail_json);
  if (entry.kind === 'card') revertCard(writers, entry.key, detail as CardDetail);
  else if (entry.kind === 'company')
    revertCompany(writers.db, detail as CompanyDetail, writers.now);
  else showRows(writers.db, (detail as { rowIds: string[] }).rowIds);
  writers.db.prepare('DELETE FROM foreign_source_journal WHERE id = ?').run(entry.id);
}

/** Одна часть отката, от последней записи журнала к первой. */
export function revertForeignSourcesStep(
  db: DatabaseSync,
  options: { readonly now?: number; readonly maxCards?: number; readonly budgetMs?: number } = {},
): { readonly restored: number; readonly left: number } {
  if (!tableExists(db, 'foreign_source_journal')) return { restored: 0, left: 0 };
  const writers = prepareSplitWriters(db, options.now ?? Date.now());
  const last = db.prepare('SELECT * FROM foreign_source_journal ORDER BY id DESC LIMIT 1');
  const startedAt = performance.now();
  let restored = 0;
  db.exec('BEGIN IMMEDIATE');
  try {
    while (
      restored < (options.maxCards ?? FOREIGN_CARDS_PER_STEP) &&
      performance.now() - startedAt <= (options.budgetMs ?? FOREIGN_BUDGET_MS)
    ) {
      const entry = last.get() as unknown as ForeignJournalRow | undefined;
      if (!entry) break;
      revertEntry(writers, entry);
      restored += 1;
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  const { left } = db.prepare('SELECT count(*) AS left FROM foreign_source_journal').get() as {
    left: number;
  };
  return { restored, left };
}
