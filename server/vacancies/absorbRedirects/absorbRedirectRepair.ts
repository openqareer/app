/**
 * B959: переходы, чью карточку сведение поглотило до появления `absorbRedirects`. Цель ищется по
 * вакансии-основателю; переставляется переход, только если страница новой карточки открыта и
 * показывает то же объявление, что показывал старый адрес (его ссылка лежит в журнале разбиения). `back` возвращает всё записанное по журналу.
 */
import type { DatabaseSync } from 'node:sqlite';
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

/** Чтение журнала разбиения занимает на проде 1–9 мс на адрес. */
const ROWS_PER_STEP = 50;
const FIRST_STEP_MS = 5 * 60_000;
const BETWEEN_STEPS_MS = 60_000;
const CLUSTER_PREFIX = 'cluster-';

export interface RepairStepResult {
  readonly checked: number;
  /** Сколько переставлено, а в `count` сколько было бы. */
  readonly fixable: number;
  /** Откуда продолжать; пусто, когда проход закончен. */
  readonly last: string;
  readonly ms: number;
}

function prepareTargetSearch(db: DatabaseSync) {
  const holders = db.prepare(
    `SELECT cluster_id AS id, source_url AS url
       FROM vacancy_cluster_keys JOIN catalog_entries USING (cluster_id)
      WHERE kind = 'member' AND key = ? AND ${publicCatalogEntrySql()} ORDER BY 1`,
  );
  const oldPage = db.prepare(
    `SELECT json_extract(e.value, '$.source_url') AS url
       FROM cluster_split_journal j, json_each(j.old_catalog_json, '$.catalog_entries') e
      WHERE j.step_id = ? AND json_extract(e.value, '$.entry_key') = ? LIMIT 1`,
  );
  return ({ new_cluster_id: goneId, step_id: step, old_key: key }: RedirectRow) => {
    const found = holders.all(goneId.slice(CLUSTER_PREFIX.length)) as { id: string; url: string }[];
    if (found.length === 0) return undefined;
    const old = oldPage.get(step, key) as { url: string } | undefined;
    return found.find((holder) => holder.id !== goneId && isSameAd(old?.url, holder.url))?.id;
  };
}

export function repairAbsorbedTargets(
  db: DatabaseSync,
  mode: 'count' | 'on',
  after: string,
  options: { readonly limit?: number; readonly now?: number } = {},
): RepairStepResult {
  const startedAt = performance.now();
  const limit = options.limit ?? ROWS_PER_STEP;
  db.exec(JOURNAL_TABLE);
  const targetOf = prepareTargetSearch(db);
  const rows = db
    .prepare(
      `SELECT * FROM vacancy_catalog_redirects r
        WHERE old_key > ? AND new_cluster_id <> '' AND step_id LIKE 'split-%'
          AND NOT EXISTS (SELECT 1 FROM absorb_redirect_journal j WHERE j.old_key = r.old_key)
          AND NOT EXISTS (SELECT 1 FROM vacancy_clusters c WHERE c.id = r.new_cluster_id)
        ORDER BY old_key LIMIT ?`,
    )
    .all(after, limit) as unknown as RedirectRow[];
  const found = rows.flatMap((row) => {
    const target = targetOf(row);
    return target ? [{ row, target }] : [];
  });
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
    checked: rows.length,
    fixable: found.length,
    last: rows.length === limit ? rows.at(-1)!.old_key : '',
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
