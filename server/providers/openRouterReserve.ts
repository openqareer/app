import type { DatabaseSync } from 'node:sqlite';

/**
 * 31.12: the OpenRouter balance is one for everybody and is not topped up for now. Its last
 * dollars belong to what a candidate asks for himself: letters, resumes and the consultant.
 * Background work stops while less than this is left.
 */
export const BACKGROUND_RESERVE_USD = 5;

/** Why a background call was refused; the job waits in its queue and spends no attempt. */
export const BALANCE_RESERVE = 'balance_reserve';

/**
 * Bulk tasks a candidate is waiting for: facts from his answer to the consultant, the steps of the
 * skill check and the check of an auto-apply letter, without which it is not sent. Letters, resumes
 * and the consultant's turn have their own queue of models. Any other task, a new one too, is
 * background.
 */
const CANDIDATE_TASKS: ReadonlySet<string> = new Set([
  'candidate-facts',
  'structured-stage',
  'letter-facts',
]);

/** One row, written by the maintenance process and read by every process that calls a model. */
export function ensureBalanceTable(database: DatabaseSync): void {
  database.exec(
    'CREATE TABLE IF NOT EXISTS openrouter_balance(id INTEGER PRIMARY KEY CHECK(id=1),remaining_usd REAL NOT NULL,checked_at TEXT NOT NULL)',
  );
}

export function recordBalance(
  database: DatabaseSync,
  remainingUsd: number,
  checkedAt: string,
): void {
  ensureBalanceTable(database);
  database
    .prepare(
      'INSERT INTO openrouter_balance(id,remaining_usd,checked_at) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET remaining_usd=excluded.remaining_usd,checked_at=excluded.checked_at',
    )
    .run(remainingUsd, checkedAt);
}

/** An unknown balance holds nothing back: before the first check the spend caps still apply. */
export function heldForCandidates(database: DatabaseSync, task: string): boolean {
  if (CANDIDATE_TASKS.has(task)) return false;
  const row = database.prepare('SELECT remaining_usd FROM openrouter_balance WHERE id=1').get() as
    { remaining_usd: number } | undefined;
  return row !== undefined && row.remaining_usd < BACKGROUND_RESERVE_USD;
}
