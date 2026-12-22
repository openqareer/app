/**
 * B761: токены, чья корзина достигла потолка. Без памяти каждый такой токен в каждой
 * партии заново читал 2 000 строк индекса (12,5 % профиля после стоп-листа). Раз в
 * `OVER_CAP_TOKENS_TTL_MS` память сбрасывается — токен, ставший редким, вернётся.
 *
 * Там же точные размеры таких корзин: их считает сторона, где все токены за потолком.
 * B901: счёт корзины на сотни тысяч записей занимал до 1,4 с (20 с из 300 на проде), а
 * перезапуск терял память. Порядок крупных корзин за день почти не меняется: размеры
 * живут сутки и лежат в базе.
 */
import type { DatabaseSync } from 'node:sqlite';
import { createPassCursor, type PassCursor } from '../maintenance/passCursor';

/** Сколько живёт память о токенах за потолком: корзина «group» за час не станет редкой. */
export const OVER_CAP_TOKENS_TTL_MS = 60 * 60_000;
export const EXACT_SIZES_TTL_MS = 24 * 60 * 60_000;

interface SavedSizes {
  readonly sinceMs: number;
  readonly sizes: ReadonlyArray<[string, number]>;
}

function isSaved(value: unknown): value is SavedSizes {
  const saved = value as Partial<SavedSizes> | null | undefined;
  return typeof saved?.sinceMs === 'number' && Array.isArray(saved.sizes);
}

export class OverCapTokens {
  private keys = new Set<string>();
  private since: number | undefined;
  private exact = new Map<string, number>();
  private exactSince: number | undefined;
  private store: PassCursor<SavedSizes> | undefined;

  constructor(private readonly database: DatabaseSync) {}

  has(key: string, nowMs: number): boolean {
    this.expireKeys(nowMs);
    return this.keys.has(key);
  }

  add(key: string): void {
    this.keys.add(key);
  }

  exactSize(key: string, nowMs: number): number | undefined {
    this.expireSizes(nowMs);
    return this.exact.get(key);
  }

  /** Вызывается после `exactSize` той же партии: тот задаёт начало суток. */
  rememberExact(key: string, size: number): void {
    this.exact = new Map(this.exact).set(key, size);
    const sinceMs = this.exactSince;
    if (sinceMs === undefined) return;
    try {
      this.saved().save({ sinceMs, sizes: [...this.exact] });
    } catch (error: unknown) {
      // Занятая база не должна останавливать сведение: размер остаётся в памяти.
      console.warn('cluster-exact-sizes-not-saved', (error as Error).name);
    }
  }

  private saved(): PassCursor<SavedSizes> {
    this.store ??= createPassCursor(this.database, {
      name: 'cluster-exact-sizes',
      version: '1',
      accepts: isSaved,
    });
    return this.store;
  }

  private expireKeys(nowMs: number): void {
    if (this.since !== undefined && nowMs - this.since < OVER_CAP_TOKENS_TTL_MS) return;
    this.keys = new Set();
    this.since = nowMs;
  }

  private expireSizes(nowMs: number): void {
    if (this.exactSince === undefined) {
      const saved = this.saved().load();
      this.exact = new Map(saved?.sizes);
      this.exactSince = saved?.sinceMs ?? nowMs;
    }
    if (nowMs - this.exactSince < EXACT_SIZES_TTL_MS) return;
    this.exact = new Map();
    this.exactSince = nowMs;
  }
}
