import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { AuthService } from '../../auth/authService';
import { closePgLite, closePgTestPools, freshPgPool } from '../../auth/postgres/pgTestPool';
import type { PgPool } from '../../data/postgres/pgPool';
import { SqliteCandidateStore } from '../../data/sqliteCandidateStore';
import { describeBillingStoreContract } from '../billingStore.contract';
import { SqliteBillingRepository } from '../sqliteBillingRepository';
import { transferBilling } from './billingTransfer';
import { postgresBillingStore } from './postgresBillingStore';

const cleanups: Array<() => void> = [];
afterEach(async () => {
  cleanups.splice(0).reverse().forEach((cleanup) => cleanup());
  await closePgTestPools();
});
afterAll(closePgLite);

async function addUser(pool: PgPool, id: string, email: string | null = null) {
  await pool.query(
    `INSERT INTO candidates (id, token_hash, data_class, locale, created_at, updated_at)
     VALUES ($1, $1, 'synthetic', 'ru-RU', 'now', 'now')`,
    [`cand-${id}`],
  );
  await pool.query(
    `INSERT INTO users (id, username, role, password_salt, password_hash, candidate_id, is_test, email, created_at, updated_at)
     VALUES ($1, $1, 'candidate', 's', 'h', $2, 0, $3, 'now', 'now')`,
    [id, `cand-${id}`, email],
  );
}

describe('B859: деньги в PostgreSQL', () => {
  describeBillingStoreContract('PostgreSQL', async () => {
    const pool = await freshPgPool();
    return {
      store: postgresBillingStore(pool),
      addUser: (id, email) => addUser(pool, id, email),
      candidateOf: async (id) => `cand-${id}`,
      cancellationsOf: (id) =>
        pool.query<{ actorUserId: string | null; detailCode: string | null }>(
          `SELECT actor_user_id AS "actorUserId", detail_code AS "detailCode" FROM billing_events
           WHERE user_id = $1 AND event_type = 'subscription.auto_renew_disabled'`,
          [id],
        ),
    };
  });

  /** SQLite с двумя оплатами; счёт с номером 40 был выдан и удалён — номер занят навсегда. */
  function sqliteWithPayments() {
    const directory = mkdtempSync(join(tmpdir(), 'oq-billing-transfer-'));
    const databasePath = join(directory, 'billing.db');
    const candidates = new SqliteCandidateStore({ databasePath, encryptionKey: Buffer.alloc(32, 8) });
    const auth = new AuthService({ databasePath });
    const repository = new SqliteBillingRepository({ databasePath });
    const database = new DatabaseSync(databasePath);
    cleanups.push(() => rmSync(directory, { recursive: true, force: true }), () => candidates.close(), () => auth.close(), () => repository.close(), () => database.close());
    for (const [index, id] of ['u1', 'u2'].entries()) {
      const candidate = candidates.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
      database
        .prepare(
          `INSERT INTO users (id, username, role, password_salt, password_hash, candidate_id, is_test, created_at, updated_at)
           VALUES (?, ?, 'candidate', 's', 'h', ?, 0, 'now', 'now')`,
        )
        .run(id, id, candidate.id);
      const reserved = repository.reserveCheckout({
        userId: id, planId: 'pro', amountKopecks: 199_000 + index, idempotencyKey: 'k', autoRenewOptIn: true,
        testMode: true, now: '2026-11-10T10:00:00.000Z',
      });
      if (reserved.kind !== 'created') throw new Error(reserved.kind);
      repository.applySuccessfulInvoice({ invoiceId: reserved.invoice.invoiceId, paymentMethod: null, paidAt: '2026-11-10T10:00:00.000Z' });
    }
    database.exec(
      `INSERT INTO billing_price_currency (user_id, currency, locked_at) VALUES ('u2', 'USD', '2026-11-10T10:00:00.000Z');
       INSERT INTO billing_fx_guard (code, rate, accepted_at, jump_rate) VALUES ('USD', 90.5, '2026-11-10T10:00:00.000Z', 130);
       UPDATE billing_invoices SET price_currency = 'USD', price_minor = 3900, fx_rate = 90.5,
         fx_rate_date = '2026-11-10' WHERE user_id = 'u2'`,
    );
    database.prepare("UPDATE sqlite_sequence SET seq = 40 WHERE name = 'billing_invoices'").run();
    return database;
  }

  it('перенос сохраняет строки и суммы; новый номер счёта выше всех выданных в SQLite', async () => {
    const source = sqliteWithPayments();
    const pool = await freshPgPool();
    await addUser(pool, 'u1');
    await addUser(pool, 'u2');
    const report = await transferBilling(source, pool);
    expect(report).toEqual({
      billing_invoices: 2, billing_subscriptions: 2, billing_reminders: 0, billing_events: 2, billing_pro_trials: 0,
      billing_price_currency: 1, billing_fx_guard: 1,
    });
    expect(await pool.query('SELECT user_id, currency FROM billing_price_currency')).toEqual([
      { user_id: 'u2', currency: 'USD' },
    ]);
    expect(await pool.query('SELECT rate, jump_rate FROM billing_fx_guard')).toEqual([{ rate: 90.5, jump_rate: 130 }]);
    const [dollar] = await postgresBillingStore(pool).listPaidInvoices('u2');
    expect(dollar).toMatchObject({ priceCurrency: 'USD', priceMinor: 3_900, fxRate: 90.5, legalVersion: expect.any(String) });
    const [sum] = await pool.query<{ sum: string | number }>('SELECT SUM(amount_kopecks) AS sum FROM billing_invoices');
    expect(Number(sum?.sum)).toBe(398_001);
    const store = postgresBillingStore(pool);
    expect((await store.getSubscription('u2', '2026-11-11T00:00:00.000Z'))?.planId).toBe('pro');
    const next = await store.reserveCheckout({
      userId: 'u1', planId: 'max', amountKopecks: 1, idempotencyKey: 'k2', autoRenewOptIn: false, testMode: true,
      now: '2026-11-12T00:00:00.000Z',
    });
    expect(next.kind === 'created' && next.invoice.invoiceId).toBe(41);
    await expect(transferBilling(source, pool)).rejects.toThrow('billing_transfer_target_not_empty');
  });

  it('в PostgreSQL есть каждый столбец каждой денежной таблицы SQLite', async () => {
    const source = sqliteWithPayments();
    const pool = await freshPgPool();
    const tables = source
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'billing\\_%' ESCAPE '\\'")
      .all() as Array<{ name: string }>;
    let compared = 0;
    for (const { name } of tables) {
      const columns = await pool.query<{ column_name: string }>(
        'SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = $1',
        [name],
      );
      // Квоты, консультации и расход остаются в SQLite: их таблиц в PostgreSQL нет.
      if (columns.length === 0) continue;
      compared += 1;
      const expected = source.prepare(`PRAGMA table_info(${name})`).all() as Array<{ name: string }>;
      expect(columns.map((c) => c.column_name).sort()).toEqual(expected.map((c) => c.name).sort());
    }
    expect(compared).toBe(7);
  });

  it('перенос отменяется, если счёт перенесён не тем же: владелец или статус разошлись', async () => {
    const source = sqliteWithPayments();
    const pool = await freshPgPool();
    await addUser(pool, 'u1');
    await addUser(pool, 'u2');
    await pool.query(
      `CREATE FUNCTION spoil() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN NEW.status := 'failed'; RETURN NEW; END $$`,
    );
    await pool.query('CREATE TRIGGER spoil BEFORE INSERT ON billing_invoices FOR EACH ROW EXECUTE FUNCTION spoil()');
    await expect(transferBilling(source, pool)).rejects.toThrow('billing_transfer_totals_mismatch');
  });

  it('перенос без пользователя в PostgreSQL не оставляет половины', async () => {
    const source = sqliteWithPayments();
    const pool = await freshPgPool();
    await addUser(pool, 'u1');
    await expect(transferBilling(source, pool)).rejects.toThrow();
    const [count] = await pool.query<{ n: string | number }>('SELECT COUNT(*) AS n FROM billing_invoices');
    expect(Number(count?.n)).toBe(0);
  });

  it('удаление пользователя оставляет счёт без владельца, а журнал не переписывается', async () => {
    const pool = await freshPgPool();
    await addUser(pool, 'u1');
    const store = postgresBillingStore(pool);
    const reserved = await store.reserveCheckout({
      userId: 'u1', planId: 'pro', amountKopecks: 100, idempotencyKey: 'k', autoRenewOptIn: true, testMode: true,
      now: '2026-11-10T10:00:00.000Z',
    });
    if (reserved.kind !== 'created') throw new Error(reserved.kind);
    await store.applySuccessfulInvoice({ invoiceId: reserved.invoice.invoiceId, paymentMethod: null, paidAt: '2026-11-10T10:00:00.000Z' });
    // Событие отмены ссылается на пользователя дважды (владелец и действующее лицо).
    await store.cancelRenewal('u1', '2026-11-10T11:00:00.000Z');
    await pool.query("UPDATE billing_subscriptions SET auto_renew = 1 WHERE user_id = 'u1'");
    await expect(pool.query("UPDATE billing_events SET detail_code = 'x'")).rejects.toThrow('billing_events_are_immutable');
    await expect(pool.query('DELETE FROM billing_events')).rejects.toThrow('billing_events_are_immutable');
    await pool.query("INSERT INTO billing_price_currency (user_id, currency, locked_at) VALUES ('u1', 'USD', 'now')");
    await pool.query("DELETE FROM users WHERE id = 'u1'");
    expect(await pool.query('SELECT 1 FROM billing_price_currency')).toEqual([]);
    expect(await store.getInvoice(reserved.invoice.invoiceId)).toMatchObject({ userId: null, status: 'paid' });
  });
});
