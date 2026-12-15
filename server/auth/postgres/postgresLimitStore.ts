import { createHmac } from 'node:crypto';
import type { PgPool, PgSession } from '../../data/postgres/pgPool';
import { deriveKey } from '../derivedHmacKey';
import { retryAfterSeconds, type LimitRule, type LimitStore, type WindowHit } from '../limitStore';

const PURGE_BATCH = 500;
const HIT_ATTEMPTS = 3;

interface WindowRow {
  count: number;
  started_at: string;
}
const MAX_ROW_LIFETIME_MS = 24 * 60 * 60 * 1_000;

/** Те же правила, что у SQLite-реализации; ключи тоже HMAC с секретом сервера. */
export class PostgresLimitStore implements LimitStore {
  private readonly hmacKey: Buffer;

  constructor(
    private readonly pool: PgPool,
    secret: Buffer,
  ) {
    this.hmacKey = deriveKey(secret, 'limit-store-key');
  }

  private keyOf(key: string): string {
    return createHmac('sha256', this.hmacKey).update(key).digest('hex');
  }

  checkAndRecord(keys: readonly string[], rule: LimitRule, now: number): Promise<number | null> {
    return this.pool.transaction((tx) => this.recordOn(tx, keys, rule, now));
  }

  /** Внутри чужой транзакции: смена почты считает лимит вместе со своей записью. */
  async recordOn(
    tx: PgSession,
    keys: readonly string[],
    rule: LimitRule,
    now: number,
  ): Promise<number | null> {
    const hashed = [...new Set(keys.map((key) => this.keyOf(key)))].sort();
    // Блокировки по ключам в одном порядке: параллельные проверки не рвут друг друга и не ждут по кругу.
    for (const key of hashed) await tx.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [key]);
    const since = now - rule.windowMs;
    let wait = 0;
    for (const key of hashed) {
      const rows = await tx.query<{ at: string }>(
        'SELECT at FROM limit_events WHERE key = $1 AND at > $2 ORDER BY at ASC',
        [key, since],
      );
      if (rows.length >= rule.max) {
        wait = Math.max(wait, retryAfterSeconds(Number(rows[0]!.at), rule.windowMs, now));
      }
    }
    if (wait > 0) return wait;
    const expiresAt = now + Math.min(rule.windowMs, MAX_ROW_LIFETIME_MS);
    for (const key of hashed) {
      await tx.query('INSERT INTO limit_events (key, at, expires_at) VALUES ($1, $2, $3)', [key, now, expiresAt]);
    }
    return null;
  }

  async hit(key: string, windowMs: number, now: number, max: number): Promise<WindowHit> {
    const hashed = this.keyOf(key);
    const lifetime = Math.min(windowMs, MAX_ROW_LIFETIME_MS);
    // Очистка может удалить строку между вставкой и чтением: тогда вставка повторяется.
    for (let attempt = 0; attempt < HIT_ATTEMPTS; attempt += 1) {
      const written = await this.upsertWindow(hashed, now, now + lifetime, windowMs, max);
      const row = written ?? (await this.readWindow(hashed));
      if (row) return { count: Number(row.count), resetInMs: Number(row.started_at) + windowMs - now };
    }
    // Исход без падения: строку удаляют снова и снова, значит она давно просрочена — это первое событие окна.
    return { count: 1, resetInMs: windowMs };
  }

  private async upsertWindow(key: string, now: number, expiresAt: number, windowMs: number, max: number) {
    const rows = await this.pool.query<WindowRow>(
      `INSERT INTO limit_windows (key, count, started_at, expires_at) VALUES ($1, 1, $2, $3)
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN limit_windows.started_at + $4 <= $2 THEN 1 ELSE limit_windows.count + 1 END,
         expires_at = CASE WHEN limit_windows.started_at + $4 <= $2 THEN $3 ELSE limit_windows.expires_at END,
         started_at = CASE WHEN limit_windows.started_at + $4 <= $2 THEN $2 ELSE limit_windows.started_at END
       WHERE limit_windows.started_at + $4 <= $2 OR limit_windows.count <= $5
       RETURNING count, started_at`,
      [key, now, expiresAt, windowMs, max],
    );
    return rows[0];
  }

  private async readWindow(key: string) {
    const rows = await this.pool.query<WindowRow>(
      'SELECT count, started_at FROM limit_windows WHERE key = $1',
      [key],
    );
    return rows[0];
  }

  async clear(): Promise<void> {
    await this.pool.query('DELETE FROM limit_events');
    await this.pool.query('DELETE FROM limit_windows');
  }

  /** Порциями по 500 строк, чтобы очистка не держала запись надолго. */
  async purgeExpired(now: number = Date.now()): Promise<number> {
    let total = 0;
    for (const table of ['limit_events', 'limit_windows']) {
      for (;;) {
        const deleted = await this.pool.query<{ one: number }>(
          `WITH gone AS (
             DELETE FROM ${table} WHERE ctid IN (SELECT ctid FROM ${table} WHERE expires_at <= $1 LIMIT ${PURGE_BATCH})
             RETURNING 1
           ) SELECT 1 AS one FROM gone`,
          [now],
        );
        total += deleted.length;
        if (deleted.length < PURGE_BATCH) break;
      }
    }
    return total;
  }
}
