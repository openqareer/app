import { retryAfterSeconds, type LimitRule, type LimitStore, type WindowHit } from './limitStore';

const MAX_KEYS = 10_000;

/** В памяти процесса: для тестов и для сборок без базы пользователей. */
export class MemoryLimitStore implements LimitStore {
  private readonly events = new Map<string, number[]>();
  private readonly windows = new Map<string, { count: number; startedAt: number }>();

  async checkAndRecord(keys: readonly string[], rule: LimitRule, now: number): Promise<number | null> {
    const live = keys.map((key) => ({
      key,
      at: (this.events.get(key) ?? []).filter((t) => now - t < rule.windowMs),
    }));
    const wait = Math.max(
      0,
      ...live.map(({ at }) => (at.length >= rule.max ? retryAfterSeconds(at[0]!, rule.windowMs, now) : 0)),
    );
    if (wait > 0) return wait;
    for (const { key, at } of live) {
      if (!this.events.has(key) && this.events.size >= MAX_KEYS) {
        const oldest = this.events.keys().next().value;
        if (oldest !== undefined) this.events.delete(oldest);
      }
      this.events.set(key, [...at, now]);
    }
    return null;
  }

  async hit(key: string, windowMs: number, now: number, max: number): Promise<WindowHit> {
    const current = this.windows.get(key);
    const fresh = !current || current.startedAt + windowMs <= now;
    const grow = fresh || current.count <= max;
    const next = fresh
      ? { count: 1, startedAt: now }
      : { count: current.count + (grow ? 1 : 0), startedAt: current.startedAt };
    this.windows.set(key, next);
    return { count: next.count, resetInMs: next.startedAt + windowMs - now };
  }

  async clear(): Promise<void> {
    this.events.clear();
    this.windows.clear();
  }
}
