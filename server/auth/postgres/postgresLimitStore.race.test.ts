import { describe, expect, it } from 'vitest';
import type { PgPool } from '../../data/postgres/pgPool';
import { PostgresLimitStore } from './postgresLimitStore';

/** Очистка удалила строку между вставкой и чтением: вход не падает. */
function poolReturning(script: Array<readonly object[]>): { pool: PgPool; calls: () => number } {
  let calls = 0;
  const pool = {
    query: async () => script[calls++] ?? [],
    transaction: async () => {
      throw new Error('не нужно');
    },
    end: async () => undefined,
  } as unknown as PgPool;
  return { pool, calls: () => calls };
}

describe('PostgresLimitStore.hit при гонке с очисткой', () => {
  it('строки нет ни после вставки, ни при чтении: вставка повторяется', async () => {
    const { pool, calls } = poolReturning([[], [], [{ count: 1, started_at: '1000' }]]);
    const hit = await new PostgresLimitStore(pool, Buffer.alloc(32, 1)).hit('k', 60_000, 1_000, 5);
    expect(hit).toEqual({ count: 1, resetInMs: 60_000 });
    expect(calls()).toBe(3);
  });

  it('очистка выигрывает каждый раз: исход без падения', async () => {
    const { pool } = poolReturning([]);
    const hit = await new PostgresLimitStore(pool, Buffer.alloc(32, 1)).hit('k', 60_000, 1_000, 5);
    expect(hit).toEqual({ count: 1, resetInMs: 60_000 });
  });
});
