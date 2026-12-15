import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SqliteLimitStore } from './sqliteLimitStore';

const SECRET = Buffer.alloc(32, 9);
const HOUR = 3_600_000;
const RULE = { max: 3, windowMs: HOUR };

function dump(database: DatabaseSync): string {
  const events = database.prepare('SELECT * FROM limit_events').all();
  const windows = database.prepare('SELECT * FROM limit_windows').all();
  return JSON.stringify([events, windows]);
}

describe('ключи лимитов не содержат персональных данных (B859)', () => {
  it('в обеих таблицах нет ни адреса, ни почты, ни логина, ни id кандидата', async () => {
    const database = new DatabaseSync(':memory:');
    const store = new SqliteLimitStore(database, SECRET);
    const keys = ['registration:203.0.113.77', 'reset:email:anna.private@example.com', 'login:anna.private', 'candidate:cand-1234'];
    await store.checkAndRecord(keys, RULE, 1_000);
    store.recordSync(['verification:ip:198.51.100.9'], RULE, 1_000);
    await store.hit('route:POST:/api/v1/auth/login:203.0.113.77', 60_000, 1_000, 5);
    const text = dump(database);
    for (const secret of ['203.0.113.77', '198.51.100.9', 'anna.private', 'example.com', 'cand-1234']) {
      expect(text).not.toContain(secret);
    }
    // счёт при этом работает по тем же ключам
    expect(await store.checkAndRecord(['login:anna.private'], { max: 1, windowMs: HOUR }, 2_000)).not.toBeNull();
  });

  it('другой секрет сервера даёт другие ключи; один секрет — одни и те же', async () => {
    const a = new DatabaseSync(':memory:');
    const b = new DatabaseSync(':memory:');
    const c = new DatabaseSync(':memory:');
    await new SqliteLimitStore(a, SECRET).checkAndRecord(['k'], RULE, 1);
    await new SqliteLimitStore(b, SECRET).checkAndRecord(['k'], RULE, 1);
    await new SqliteLimitStore(c, Buffer.alloc(32, 1)).checkAndRecord(['k'], RULE, 1);
    const key = (d: DatabaseSync) => (d.prepare('SELECT key FROM limit_events').get() as { key: string }).key;
    expect(key(a)).toBe(key(b));
    expect(key(a)).not.toBe(key(c));
  });
});

describe('очистка счётчиков по времени (B859)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('при старте и раз в час удаляет строки старше своего окна, порциями', async () => {
    vi.setSystemTime(new Date('2026-12-15T10:00:00Z'));
    const database = new DatabaseSync(':memory:');
    const store = new SqliteLimitStore(database, SECRET);
    const t0 = Date.now();
    for (let i = 0; i < 1_200; i += 1) await store.checkAndRecord([`old-${i}`], { max: 5, windowMs: HOUR }, t0);
    await store.hit('win', HOUR, t0, 5);
    await store.checkAndRecord(['fresh'], { max: 5, windowMs: 3 * HOUR }, t0);
    const count = (table: string) =>
      Number((database.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n);

    vi.setSystemTime(t0 + 2 * HOUR);
    store.startPurging();
    await vi.advanceTimersByTimeAsync(10);
    // старые 1 200 событий и окно старше часа удалены, «fresh» (окно 3 часа) жив
    expect(count('limit_events')).toBe(1);
    expect(count('limit_windows')).toBe(0);

    vi.setSystemTime(t0 + 4 * HOUR);
    await vi.advanceTimersByTimeAsync(HOUR + 10);
    expect(count('limit_events')).toBe(0);
    store.stopPurging();
  });

  it('строка не живёт дольше суток, даже если окно длиннее', async () => {
    const database = new DatabaseSync(':memory:');
    const store = new SqliteLimitStore(database, SECRET);
    await store.checkAndRecord(['long'], { max: 5, windowMs: 90 * HOUR }, 0);
    const row = database.prepare('SELECT expires_at FROM limit_events').get() as { expires_at: number };
    expect(row.expires_at).toBe(24 * HOUR);
  });
});
