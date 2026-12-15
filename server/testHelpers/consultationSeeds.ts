import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { calendarMonthPeriod } from '../billing/tariffQuotas';

export function withDatabase<T>(databasePath: string, operation: (database: DatabaseSync) => T): T {
  const database = new DatabaseSync(databasePath);
  try {
    return operation(database);
  } finally {
    database.close();
  }
}

/** Заводит в журнале `count` посчитанных диалогов текущего месяца, по одной реплике в каждом. */
export function seedDialogs(databasePath: string, count: number, at = new Date().toISOString()) {
  withDatabase(databasePath, (database) => {
    const { candidate_id: candidateId } = database
      .prepare('SELECT candidate_id FROM users')
      .get() as { candidate_id: string };
    const offset = (
      database.prepare('SELECT COUNT(*) AS n FROM consultation_usage_events').get() as { n: number }
    ).n;
    const insert = database.prepare(
      `INSERT INTO consultation_usage_events
         (candidate_id, idempotency_key, conversation_id, period_started_at, uses, created_at)
       VALUES (?, ?, ?, ?, 1, ?)`,
    );
    for (let index = offset; index < offset + count; index += 1)
      insert.run(
        candidateId,
        `seed-${index}`,
        `seed-dialog-${index}`,
        calendarMonthPeriod(at).startedAt,
        at,
      );
  });
}

/** Заводит `turns` ходов в одном диалоге: потолок длины и суточный предел. */
export function seedTurns(
  databasePath: string,
  conversationId: string,
  turns: number,
  at = new Date().toISOString(),
) {
  withDatabase(databasePath, (database) => {
    const { candidate_id: candidateId } = database
      .prepare('SELECT candidate_id FROM users')
      .get() as { candidate_id: string };
    database
      .prepare(
        `INSERT INTO consultation_usage_events
           (candidate_id, idempotency_key, conversation_id, period_started_at, uses, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(
        candidateId,
        `bulk-${conversationId}`,
        conversationId,
        calendarMonthPeriod(at).startedAt,
        turns,
        at,
      );
  });
}

export function activateBasic(databasePath: string) {
  withDatabase(databasePath, (database) => {
    const { id: userId } = database.prepare('SELECT id FROM users').get() as { id: string };
    const now = new Date().toISOString();
    const ends = new Date(Date.now() + 30 * 24 * 60 * 60 * 1_000).toISOString();
    const invoice = database
      .prepare(
        `INSERT INTO billing_invoices (user_id, plan_id, amount_kopecks, idempotency_key, status,
         auto_renew_opt_in, test_mode, created_at, paid_at, updated_at)
       VALUES (?, 'basic', 99000, ?, 'paid', 0, 1, ?, ?, ?)`,
      )
      .run(userId, randomUUID(), now, now, now);
    database
      .prepare(
        `INSERT INTO billing_subscriptions (user_id, plan_id, status, current_period_started_at,
         current_period_ends_at, next_charge_at, auto_renew, parent_invoice_id, last_invoice_id, created_at, updated_at)
       VALUES (?, 'basic', 'active', ?, ?, NULL, 0, ?, ?, ?, ?)`,
      )
      .run(userId, now, ends, invoice.lastInsertRowid, invoice.lastInsertRowid, now, now);
  });
}
