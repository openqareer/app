import { createHmac } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { deriveKey } from './derivedHmacKey';
import { retryAfterSeconds, type LimitRule, type LimitStore, type WindowHit } from './limitStore';

const PURGE_INTERVAL_MS = 60 * 60 * 1_000;
const PURGE_BATCH = 500;
/** Строка счётчика не живёт дольше суток, какое бы окно ни было у правила. */
const MAX_ROW_LIFETIME_MS = 24 * 60 * 60 * 1_000;

/** Расширяющая миграция: только новые таблицы, существующие не трогаются. */
export const LIMIT_STORE_SCHEMA = `
CREATE TABLE IF NOT EXISTS limit_events (
  key TEXT NOT NULL,
  at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS limit_events_key_at ON limit_events(key, at);
CREATE INDEX IF NOT EXISTS limit_events_expires ON limit_events(expires_at);
CREATE TABLE IF NOT EXISTS limit_windows (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  started_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS limit_windows_expires ON limit_windows(expires_at);
`;

/**
 * Любой ключ лимита (адрес, почта, логин, id кандидата) превращается в HMAC-SHA256 с секретом
 * сервера в одной точке, на входе хранилища: в базе только непрозрачные значения, подобрать
 * которые без секрета нельзя. Секрет у всех узлов общий, иначе счётчики разойдутся.
 */
export class SqliteLimitStore implements LimitStore {
  private readonly hmacKey: Buffer;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly database: DatabaseSync,
    secret: Buffer,
    private readonly onError: (error: unknown) => void = () => undefined,
  ) {
    this.hmacKey = deriveKey(secret, 'limit-store-key');
    database.exec(LIMIT_STORE_SCHEMA);
  }

  private keyOf(key: string): string {
    return createHmac('sha256', this.hmacKey).update(key).digest('hex');
  }

  async checkAndRecord(keys: readonly string[], rule: LimitRule, now: number): Promise<number | null> {
    // Один синхронный блок: между BEGIN и COMMIT нет await.
    this.database.exec('BEGIN IMMEDIATE');
    try {
      const wait = this.record(keys, rule, now);
      this.database.exec('COMMIT');
      return wait;
    } catch (error) {
      try {
        if (this.database.isTransaction) this.database.exec('ROLLBACK');
      } catch {
        // SQLite уже откатил сам; причина важнее.
      }
      throw error;
    }
  }

  /** Для операций хранилища, которые уже держат транзакцию SQLite. */
  recordSync(keys: readonly string[], rule: LimitRule, now: number): number | null {
    return this.record(keys, rule, now);
  }

  private record(keys: readonly string[], rule: LimitRule, now: number): number | null {
    const hashed = keys.map((key) => this.keyOf(key));
    const since = now - rule.windowMs;
    const select = this.database.prepare(
      'SELECT at FROM limit_events WHERE key = ? AND at > ? ORDER BY at ASC',
    );
    let wait = 0;
    for (const key of hashed) {
      const rows = select.all(key, since) as Array<{ at: number }>;
      if (rows.length >= rule.max) {
        wait = Math.max(wait, retryAfterSeconds(rows[0]!.at, rule.windowMs, now));
      }
    }
    if (wait > 0) return wait;
    const expiresAt = now + Math.min(rule.windowMs, MAX_ROW_LIFETIME_MS);
    const insert = this.database.prepare(
      'INSERT INTO limit_events (key, at, expires_at) VALUES (?, ?, ?)',
    );
    for (const key of hashed) insert.run(key, now, expiresAt);
    return null;
  }

  async hit(key: string, windowMs: number, now: number, max: number): Promise<WindowHit> {
    const hashed = this.keyOf(key);
    const lifetime = Math.min(windowMs, MAX_ROW_LIFETIME_MS);
    // Счётчик, перешедший `max`, не растёт и строка не переписывается: WHERE отсекает запись.
    const written = this.database
      .prepare(
        `INSERT INTO limit_windows (key, count, started_at, expires_at) VALUES (?, 1, ?, ?)
         ON CONFLICT(key) DO UPDATE SET
           count = CASE WHEN started_at + ? <= ? THEN 1 ELSE count + 1 END,
           expires_at = CASE WHEN started_at + ? <= ? THEN ? ELSE expires_at END,
           started_at = CASE WHEN started_at + ? <= ? THEN ? ELSE started_at END
         WHERE started_at + ? <= ? OR count <= ?
         RETURNING count, started_at`,
      )
      .get(
        hashed, now, now + lifetime,
        windowMs, now,
        windowMs, now, now + lifetime,
        windowMs, now, now,
        windowMs, now, max,
      ) as { count: number; started_at: number } | undefined;
    const row =
      written ??
      (this.database
        .prepare('SELECT count, started_at FROM limit_windows WHERE key = ?')
        .get(hashed) as { count: number; started_at: number });
    return { count: Number(row.count), resetInMs: Number(row.started_at) + windowMs - now };
  }

  async clear(): Promise<void> {
    this.database.exec('DELETE FROM limit_events; DELETE FROM limit_windows;');
  }

  /**
   * Удаляет строки, чьё окно истекло, порциями по 500 с передышкой между ними, чтобы одна
   * очистка не держала запись надолго. Возвращает число удалённых строк.
   */
  async purgeExpired(now: number = Date.now()): Promise<number> {
    let total = 0;
    for (const table of ['limit_events', 'limit_windows']) {
      const remove = this.database.prepare(
        `DELETE FROM ${table} WHERE rowid IN (SELECT rowid FROM ${table} WHERE expires_at <= ? LIMIT ${PURGE_BATCH})`,
      );
      for (;;) {
        const deleted = Number(remove.run(now).changes);
        total += deleted;
        if (deleted < PURGE_BATCH) break;
        await new Promise<void>((resolve) => setImmediate(resolve));
      }
    }
    return total;
  }

  /** Очистка при старте и затем раз в час; таймер не удерживает процесс. */
  startPurging(): void {
    if (this.timer) return;
    const run = () => {
      this.purgeExpired().catch((error: unknown) => this.onError(error));
    };
    run();
    this.timer = setInterval(run, PURGE_INTERVAL_MS);
    this.timer.unref();
  }

  stopPurging(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}
