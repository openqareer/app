import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import {
  MIGRATION_35,
  VACANCY_CLUSTER_INPUT_TABLE,
  VACANCY_POOL_INDEX_TABLE,
} from '../data/sqliteSchema';
import { scheduleMatchFacts } from './matchFactsSchedule';
import { backfillMatchFactsBatch, ensureMatchFacts, isMatchFactsReady } from './matchFactsTable';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it('B878: на базе с законченным переносом триггер прошлого выпуска заменяется', () => {
  const database = new DatabaseSync(':memory:');
  database.exec(MIGRATION_35 + VACANCY_POOL_INDEX_TABLE + VACANCY_CLUSTER_INPUT_TABLE);
  ensureMatchFacts(database);
  while (!backfillMatchFactsBatch(database, 100).completed) {
    /* до конца пула */
  }
  database.exec(`DROP TRIGGER vacancy_match_facts_index_change;
    CREATE TRIGGER vacancy_match_facts_index_update AFTER UPDATE ON vacancy_pool_index
    BEGIN DELETE FROM vacancy_match_facts WHERE id = NEW.id; END;`);
  const log = { info: vi.fn(), error: vi.fn() };
  const stop = scheduleMatchFacts(database, log);
  vi.advanceTimersByTime(10 * 60_000);
  stop();
  const triggers = database
    .prepare("SELECT name FROM sqlite_master WHERE name LIKE 'vacancy_match_facts_index_%'")
    .all()
    .map((row) => row.name);
  expect(triggers).toContain('vacancy_match_facts_index_change');
  expect(triggers).not.toContain('vacancy_match_facts_index_update');
  expect(isMatchFactsReady(database)).toBe(true);
  expect(log.error).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});
