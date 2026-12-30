import type { DatabaseSync } from 'node:sqlite';
import type { ExpiredPurge, ExpiredPurgeStep } from './expiredPurge';
import { backfillMatchFactsBatch, ensureMatchFacts } from './matchFactsTable';

/** Узкая таблица и ключи склеек заполнены, как на проде: без них чистка отказывает. */
export function readyForPurge(database: DatabaseSync): void {
  ensureMatchFacts(database);
  while (!backfillMatchFactsBatch(database, 500).completed);
  database.exec('INSERT OR REPLACE INTO cluster_keys_backfill_state (id, completed) VALUES (1, 1)');
}

/** Порции до конца прохода; возвращает итог. */
export function finishPass(purge: ExpiredPurge): ExpiredPurgeStep {
  for (;;) {
    const step = purge.step();
    if (step.passFinished) return step;
  }
}
