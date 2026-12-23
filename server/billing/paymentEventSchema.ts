/** B875: журнал событий оплаты — чтобы каждая оплата и каждый срыв были видны владельцу. */
export const MIGRATION_PAYMENT_EVENTS = `
CREATE TABLE payment_events (
  event_id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('created', 'paid', 'gateway_failed', 'result_rejected', 'abandoned', 'second_payment')),
  reason TEXT CHECK (reason IN ('bad_signature', 'unknown_invoice', 'amount_mismatch', 'not_payable')),
  invoice_id INTEGER,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  dedupe_key TEXT NOT NULL UNIQUE,
  attempts INTEGER NOT NULL DEFAULT 1,
  occurred_at TEXT NOT NULL,
  notify_after TEXT,
  notify_tries INTEGER NOT NULL DEFAULT 0,
  notified_at TEXT
) STRICT;

CREATE INDEX payment_events_invoice ON payment_events(invoice_id, event_id);
CREATE INDEX payment_events_outbox ON payment_events(notify_after) WHERE notified_at IS NULL;
`;
