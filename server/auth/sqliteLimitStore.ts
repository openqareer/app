import type { DatabaseSync } from 'node:sqlite';
import { retryAfterSeconds, type LimitRule, type LimitStore, type WindowHit } from './limitStore';

const PURGE_EVERY = 256;
const PURGE_AFTER_MS = 24 * 60 * 60 * 1_000;

/** Расширяющая миграция: только новые таблицы, существующие не трогаются. */
export const LIMIT_STORE_SCHEMA = `
CREATE TABLE IF NOT EXISTS limit_events (
  key TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS limit_events_key_at ON limit_events(key, at);
CREATE INDEX IF NOT EXISTS limit_events_at ON limit_events(at);
CREATE TABLE IF NOT EXISTS limit_windows (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  started_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS limit_windows_started ON limit_windows(started_at);
`;

export class SqliteLimitStore implements LimitStore {
  private calls = 0;

  constructor(private readonly database: DatabaseSync) {
    database.exec(LIMIT_STORE_SCHEMA);
  }

  async checkAndRecord(keys: readonly string[], rule: LimitRule, now: number): Promise<number | null> {
    // Один синхронный блок: между BEGIN и COMMIT нет await.
    this.database.exec('BEGIN IMMEDIATE');
    try {
      const wait = this.record(keys, rule, now);
      this.database.exec('COMMIT');
      this.purgeSometimes(now);
      return wait;
    } catch (error) {
      try {
        this.database.exec('ROLLBACK');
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
    const since = now - rule.windowMs;
    const select = this.database.prepare(
      'SELECT at FROM limit_events WHERE key = ? AND at > ? ORDER BY at ASC',
    );
    let wait = 0;
    for (const key of keys) {
      const rows = select.all(key, since) as Array<{ at: number }>;
      if (rows.length >= rule.max) {
        wait = Math.max(wait, retryAfterSeconds(rows[0]!.at, rule.windowMs, now));
      }
    }
    if (wait > 0) return wait;
    const insert = this.database.prepare('INSERT INTO limit_events (key, at) VALUES (?, ?)');
    for (const key of keys) insert.run(key, now);
    return null;
  }

  async hit(key: string, windowMs: number, now: number, max: number): Promise<WindowHit> {
    // Счётчик, перешедший `max`, не растёт и строка не переписывается: WHERE отсекает запись.
    const written = this.database
      .prepare(
        `INSERT INTO limit_windows (key, count, started_at) VALUES (?, 1, ?)
         ON CONFLICT(key) DO UPDATE SET
           count = CASE WHEN started_at + ? <= ? THEN 1 ELSE count + 1 END,
           started_at = CASE WHEN started_at + ? <= ? THEN ? ELSE started_at END
         WHERE started_at + ? <= ? OR count <= ?
         RETURNING count, started_at`,
      )
      .get(key, now, windowMs, now, windowMs, now, now, windowMs, now, max) as
      | { count: number; started_at: number }
      | undefined;
    const row =
      written ??
      (this.database
        .prepare('SELECT count, started_at FROM limit_windows WHERE key = ?')
        .get(key) as { count: number; started_at: number });
    this.purgeSometimes(now);
    return { count: Number(row.count), resetInMs: Number(row.started_at) + windowMs - now };
  }

  async clear(): Promise<void> {
    this.database.exec('DELETE FROM limit_events; DELETE FROM limit_windows;');
  }

  private purgeSometimes(now: number): void {
    this.calls += 1;
    if (this.calls % PURGE_EVERY !== 0) return;
    const cutoff = now - PURGE_AFTER_MS;
    this.database.prepare('DELETE FROM limit_events WHERE at <= ?').run(cutoff);
    this.database.prepare('DELETE FROM limit_windows WHERE started_at <= ?').run(cutoff);
  }
}
