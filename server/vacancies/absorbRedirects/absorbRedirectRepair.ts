/**
 * B959: переходы, чью карточку сведение поглотило до появления `absorbRedirects`. Цель ищется по
 * вакансии-основателю; переставляется переход, только если страница новой карточки открыта и
 * показывает то же объявление, что показывал старый адрес (его ссылка лежит в журнале разбиения).
 * `back` возвращает всё записанное по журналу.
 */
import type { DatabaseSync } from 'node:sqlite';
import { readJournalState, type JournalState } from '../../storePack/packedFields';
import { readDiskCapacity } from '../diskCapacity';
import { publicCatalogEntrySql } from '../catalogTextHidden';
import { CRITICAL_FREE_MB, hasWriteRoomMb } from '../diskGuard';
import { createLoopGate } from '../loopGate';
import { createWalGate } from '../textFillGuard';
import { revertAbsorbRedirects } from './absorbRedirectRevert';
import {
  JOURNAL_TABLE,
  prepareRedirectMoves,
  type AbsorbRedirectMode,
  type RedirectRow,
} from './absorbRedirects';
import { isSameAd } from './sameAd';

/** Весь проход на проде: 2 143 перехода, 0,5 с с холодным чтением, самая долгая строка 45 мс. */
const STEP_BUDGET_MS = 100;
const FIRST_STEP_MS = 5 * 60_000;
const BETWEEN_STEPS_MS = 60_000;
const CLUSTER_PREFIX = 'cluster-';

export interface RepairStepResult {
  /** Переходы, чьей карточки больше нет. */
  readonly checked: number;
  /** Сколько переставлено, а в `count` сколько было бы. */
  readonly fixable: number;
  /** Откуда продолжать; пусто, когда проход закончен. */
  readonly last: string;
  readonly ms: number;
}

interface OldPage {
  readonly entry_key: string;
  readonly source_url?: string;
}

/** Ссылка, которую показывал прежний адрес: первая страница с этим ключом в журнале шага. */
function prepareOldPages(db: DatabaseSync): (step: string, key: string) => string | undefined {
  const states = db.prepare(
    `SELECT old_cluster_json, old_representative, old_keys_json, old_catalog_json
       FROM cluster_split_journal WHERE step_id = ? ORDER BY id`,
  );
  return (step, key) => {
    for (const row of states.iterate(step) as unknown as Iterable<JournalState>) {
      const { catalog_entries: pages = [] } = JSON.parse(
        readJournalState(row).old_catalog_json,
      ) as { catalog_entries?: readonly OldPage[] };
      const page = pages.find((entry) => entry.entry_key === key);
      if (page) return page.source_url;
    }
    return undefined;
  };
}

function prepareTargetSearch(db: DatabaseSync) {
  const holders = db.prepare(
    `SELECT cluster_id AS id, source_url AS url
       FROM vacancy_cluster_keys JOIN catalog_entries USING (cluster_id)
      WHERE kind = 'member' AND key = ? AND ${publicCatalogEntrySql()} ORDER BY 1`,
  );
  const oldUrl = prepareOldPages(db);
  return ({ new_cluster_id: goneId, step_id: step, old_key: key }: RedirectRow) => {
    const found = holders.all(goneId.slice(CLUSTER_PREFIX.length)) as { id: string; url: string }[];
    if (found.length === 0) return undefined;
    const old = oldUrl(step, key);
    return found.find((holder) => holder.id !== goneId && isSameAd(old, holder.url))?.id;
  };
}

export function repairAbsorbedTargets(
  db: DatabaseSync,
  mode: 'count' | 'on',
  after: string,
  options: { readonly budgetMs?: number; readonly now?: number } = {},
): RepairStepResult {
  const startedAt = performance.now();
  const budgetMs = options.budgetMs ?? STEP_BUDGET_MS;
  db.exec(JOURNAL_TABLE);
  const targetOf = prepareTargetSearch(db);
  const alive = db.prepare('SELECT 1 FROM vacancy_clusters WHERE id = ?');
  const journaled = db.prepare('SELECT 1 FROM absorb_redirect_journal WHERE old_key = ?');
  const rows = db
    .prepare(
      `SELECT * FROM vacancy_catalog_redirects
        WHERE old_key > ? AND new_cluster_id <> '' AND step_id LIKE 'split-%' ORDER BY old_key`,
    )
    .iterate(after) as unknown as IterableIterator<RedirectRow>;
  const found: { readonly row: RedirectRow; readonly target: string }[] = [];
  let checked = 0;
  let last = '';
  for (const row of rows) {
    if (!alive.get(row.new_cluster_id) && !journaled.get(row.old_key)) {
      checked += 1;
      const target = targetOf(row);
      if (target) found.push({ row, target });
    }
    if (performance.now() - startedAt >= budgetMs) {
      last = row.old_key;
      break;
    }
  }
  if (mode === 'on' && found.length > 0) {
    const moves = prepareRedirectMoves(db, options.now ?? Date.now());
    db.exec('BEGIN IMMEDIATE');
    try {
      for (const { row, target } of found) moves.move('repaired', row, target);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  return {
    checked,
    fixable: found.length,
    last,
    ms: Math.round(performance.now() - startedAt),
  };
}

type Log = {
  info(context: Record<string, unknown>, message: string): void;
  error(context: Record<string, unknown>, message: string): void;
};

/** Один проход после запуска, правка или возврат: дальше переходы ведёт само слияние. */
export function scheduleAbsorbRedirectRepair(
  db: DatabaseSync,
  mode: AbsorbRedirectMode,
  log: Log,
): void {
  if (mode === 'off') return;
  const walOpen = createWalGate();
  const loopFree = createLoopGate();
  let after = '';
  const total = { checked: 0, fixable: 0 };
  const run = (): void => {
    try {
      const wal = readDiskCapacity(db.location() ?? undefined)?.walSizeMb ?? 0;
      const ready = walOpen(wal) && hasWriteRoomMb(db, CRITICAL_FREE_MB) && loopFree();
      if (ready && mode === 'back') {
        const step = revertAbsorbRedirects(db);
        log.info({ mode, ...step }, 'absorb-redirect-reverted');
        if (step.left === 0) return;
      } else if (ready && mode !== 'back') {
        const step = repairAbsorbedTargets(db, mode, after);
        after = step.last;
        total.checked += step.checked;
        total.fixable += step.fixable;
        log.info({ mode, ...step, total: { ...total } }, 'absorb-redirect-repair');
        if (!after) return;
      }
    } catch (error: unknown) {
      log.error({ mode, message: (error as Error).message }, 'absorb-redirect-repair-failed');
      return;
    }
    setTimeout(run, BETWEEN_STEPS_MS).unref();
  };
  setTimeout(run, FIRST_STEP_MS).unref();
}
