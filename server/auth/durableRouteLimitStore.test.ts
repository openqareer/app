import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { createDurableRouteLimitStore, DURABLE_ROUTE_PREFIX } from './durableRouteLimitStore';
import { SqliteLimitStore } from './sqliteLimitStore';

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

type Incr = (key: string, cb: (error: Error | null, result?: { current: number; ttl: number }) => void, window: number, max: number) => void;

function incr(store: { incr: Incr }, key: string): Promise<{ current: number; ttl: number }> {
  return new Promise((resolve, reject) => {
    store.incr(key, (error: Error | null, result?: { current: number; ttl: number }) =>
      error || !result ? reject(error ?? new Error('no result')) : resolve(result), 60_000, 5);
  });
}

describe('маршрутные лимиты входа в базе (B859)', () => {
  it('счётчик маршрута входа переживает перезапуск и общий для двух экземпляров', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'oq-route-limit-'));
    dirs.push(dir);
    const file = join(dir, 'limits.sqlite');
    const route = { routeInfo: { url: `${DURABLE_ROUTE_PREFIX}login`, method: 'POST' } };
    const first = new DatabaseSync(file);
    const A = createDurableRouteLimitStore(new SqliteLimitStore(first, Buffer.alloc(32, 5)));
    const storeA = new A({} as never).child(route as never);
    expect((await incr(storeA, '203.0.113.5')).current).toBe(1);
    expect((await incr(storeA, '203.0.113.5')).current).toBe(2);
    first.close();
    const second = new DatabaseSync(file);
    const B = createDurableRouteLimitStore(new SqliteLimitStore(second, Buffer.alloc(32, 5)));
    const storeB = new B({} as never).child(route as never);
    expect((await incr(storeB, '203.0.113.5')).current).toBe(3);
    expect((await incr(storeB, '203.0.113.6')).current).toBe(1);
    second.close();
  });

  it('остальные маршруты остаются в памяти и базу не пишут', async () => {
    const database = new DatabaseSync(':memory:');
    const Store = createDurableRouteLimitStore(new SqliteLimitStore(database, Buffer.alloc(32, 5)));
    const store = new Store({} as never).child({ routeInfo: { url: '/api/v1/market/hh', method: 'GET' } } as never);
    expect((await incr(store, '198.51.100.1')).current).toBe(1);
    const rows = database.prepare('SELECT COUNT(*) AS n FROM limit_windows').get() as { n: number };
    expect(rows.n).toBe(0);
  });
});
