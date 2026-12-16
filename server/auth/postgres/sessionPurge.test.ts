import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { postgresSessionPurge, scheduleSessionPurge } from '../sessionPurgeSchedule';
import { closePgLite, closePgTestPools, freshPgPool } from './pgTestPool';

afterEach(async () => {
  vi.useRealTimers();
  await closePgTestPools();
});
afterAll(closePgLite);

async function seed(pool: Awaited<ReturnType<typeof freshPgPool>>) {
  await pool.query(
    `INSERT INTO users (id, username, role, password_salt, password_hash, is_test, created_at, updated_at)
     VALUES ('u1', 'u1', 'admin', 's', 'h', 0, 'now', 'now')`,
  );
  for (const [hash, expires] of [
    ['old', '2026-12-16T00:00:00.000Z'],
    ['live', '2026-12-17T00:00:00.000Z'],
  ] as const) {
    await pool.query(
      `INSERT INTO sessions (token_hash, user_id, expires_at, created_at, last_seen_at, ip)
       VALUES ($1, 'u1', $2, 'now', 'now', '203.0.113.7')`,
      [hash, expires],
    );
  }
}

describe('B843/B859: часовая уборка истёкших сессий на PostgreSQL', () => {
  it('удаляет истёкшие сессии вместе с IP и не трогает живые', async () => {
    const pool = await freshPgPool();
    await seed(pool);
    expect(await postgresSessionPurge(pool)(new Date('2026-12-16T12:00:00.000Z'))).toBe(1);
    const left = await pool.query<{ token_hash: string }>('SELECT token_hash FROM sessions');
    expect(left.map((row) => row.token_hash)).toEqual(['live']);
  });

  it('расписание: первый проход через минуту, затем раз в час, журнал auth-sessions-deleted', async () => {
    vi.useFakeTimers();
    const calls: Date[] = [];
    const info = vi.fn();
    const stop = scheduleSessionPurge(async (now) => (calls.push(now), 2), { info, error: vi.fn() });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(calls).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(60 * 60_000);
    expect(calls).toHaveLength(2);
    expect(info).toHaveBeenCalledWith({ reason: 'expired', deleted: 2 }, 'auth-sessions-deleted');
    stop();
  });

  it('сбой пишет в журнал только код ошибки, расписание живёт дальше', async () => {
    vi.useFakeTimers();
    const error = vi.fn();
    const failing = vi.fn().mockRejectedValue(Object.assign(new Error('host db.internal refused'), { code: '53300' }));
    const stop = scheduleSessionPurge(failing, { info: vi.fn(), error });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(error).toHaveBeenCalledWith({ errorName: '53300' }, 'session-purge-failed');
    await vi.advanceTimersByTimeAsync(60 * 60_000);
    expect(failing).toHaveBeenCalledTimes(2);
    stop();
  });
});
