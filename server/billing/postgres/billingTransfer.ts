import type { DatabaseSync } from 'node:sqlite';
import type { PgParam, PgPool, PgSession } from '../../data/postgres/pgPool';

/** Порядок учитывает ссылки: счета раньше подписок и журнала. */
const TABLES = [
  'billing_invoices',
  'billing_subscriptions',
  'billing_reminders',
  'billing_events',
  'billing_pro_trials',
  'billing_price_currency',
  'billing_fx_guard',
] as const;

export type TransferReport = Readonly<Record<(typeof TABLES)[number], number>>;

async function copyTable(tx: PgSession, source: DatabaseSync, table: string): Promise<number> {
  const rows = source.prepare(`SELECT * FROM ${table}`).all() as Array<Record<string, PgParam>>;
  for (const row of rows) {
    const names = Object.keys(row);
    await tx.query(
      `INSERT INTO ${table} (${names.join(', ')}) VALUES (${names.map((_, index) => `$${index + 1}`).join(', ')})`,
      Object.values(row),
    );
  }
  return rows.length;
}

const INVOICE_TOTALS = 'SELECT COUNT(*) AS n FROM billing_invoices';

/** Сверка по владельцу и статусу: сколько счетов, на какую сумму и какой самый большой номер. */
const INVOICE_GROUPS = `SELECT COALESCE(user_id, '') AS owner, status, price_currency AS currency, COUNT(*) AS n,
  SUM(amount_kopecks) AS sum, SUM(COALESCE(price_minor, 0)) AS price, MAX(invoice_id) AS last
  FROM billing_invoices GROUP BY user_id, status, price_currency`;

const signature = (rows: ReadonlyArray<object>) =>
  (rows as ReadonlyArray<Record<string, unknown>>)
    .map((row) => [row.owner, row.status, row.currency, Number(row.n), Number(row.sum), Number(row.price), Number(row.last)].join('|'))
    .sort()
    .join('\n');

/**
 * Переносит деньги из SQLite одной транзакцией: пользователи уже должны лежать в PostgreSQL,
 * запись на время переноса остановлена. Расхождение в числе строк, суммах, ценах, валюте, владельцах или статусах
 * отменяет всё.
 * Следующий номер счёта идёт выше самого большого, когда-либо выданного в SQLite: номер уходит
 * в Robokassa и повторяться не может.
 */
export function transferBilling(source: DatabaseSync, pool: PgPool): Promise<TransferReport> {
  return pool.transaction(async (tx) => {
    const [existing] = await tx.query<{ n: number | string }>(INVOICE_TOTALS);
    if (Number(existing?.n) !== 0) throw new Error('billing_transfer_target_not_empty');
    const report = {} as Record<(typeof TABLES)[number], number>;
    for (const table of TABLES) {
      report[table] = await copyTable(tx, source, table);
      const [copied] = await tx.query<{ n: number | string }>(`SELECT COUNT(*) AS n FROM ${table}`);
      if (Number(copied?.n) !== report[table]) throw new Error(`billing_transfer_count_mismatch:${table}`);
    }
    const before = signature(source.prepare(INVOICE_GROUPS).all());
    if (signature(await tx.query(INVOICE_GROUPS)) !== before) throw new Error('billing_transfer_totals_mismatch');
    const issued = source
      .prepare("SELECT seq FROM sqlite_sequence WHERE name = 'billing_invoices'")
      .get() as { seq: number } | undefined;
    if (issued) {
      await tx.query("SELECT setval(pg_get_serial_sequence('billing_invoices', 'invoice_id'), $1)", [issued.seq]);
    }
    return report;
  });
}
