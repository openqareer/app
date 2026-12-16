import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { SqliteCandidateStore } from '../../data/sqliteCandidateStore';
import { AuthService } from '../authService';
import { createPostgresAuthStorage } from '../authStorage';
import { closePgLite, closePgTestPools, freshPgPool } from './pgTestPool';

afterAll(closePgLite);

/**
 * B859: весь вход на PostgreSQL (флаг включён). Одна служба, один набор хранилищ: учётки, сессии,
 * профиль, согласия, журнал и управление пользователями идут в PostgreSQL, в SQLite не пишется ничего.
 */
const directories: string[] = [];
const services: AuthService[] = [];
afterEach(async () => {
  services.splice(0).forEach((service) => service.close());
  await closePgTestPools();
  directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true }));
});

async function setup() {
  const directory = mkdtempSync(join(tmpdir(), 'openqareer-auth-pg-'));
  directories.push(directory);
  const databasePath = join(directory, 'app.db');
  const candidates = new SqliteCandidateStore({ databasePath, encryptionKey: Buffer.alloc(32, 8) });
  const pool = await freshPgPool();
  const auth = new AuthService({ databasePath, candidateStore: candidates, storage: createPostgresAuthStorage(pool, Buffer.alloc(32, 5)) });
  services.push(auth);
  await auth.seedAccounts(
    [
      { username: 'root.a', password: 'password-for-tests-a', role: 'admin' },
      { username: 'root.b', password: 'password-for-tests-b', role: 'admin' },
      { username: 'cand.a', password: 'password-for-tests-c', role: 'candidate' },
    ],
    candidates,
  );
  return { auth, pool, databasePath, candidates };
}

describe('B859: AuthService на PostgreSQL', () => {
  it('registers, logs in, edits the profile, lists and revokes sessions, records consent and audit', async () => {
    const { auth, pool, databasePath, candidates } = await setup();
    const admin = (await auth.login('root.a', 'password-for-tests-a'))!;
    const registered = await auth.register('new.user', 'password-for-tests-n', candidates);
    expect(registered.principal.username).toBe('new.user');
    await auth.updateAccount(registered.sessionToken, { headline: 'QA', location: 'Москва' });
    const snapshot = await auth.getAccount(registered.sessionToken);
    expect(snapshot).toMatchObject({ profile: { headline: 'QA', location: 'Москва' } });
    expect(snapshot?.sessions).toHaveLength(1);
    await auth.recordLegalConsent({ userId: registered.principal.userId, versionId: 'v1', documents: ['terms'] });
    expect(await auth.listConsents(registered.principal.userId)).toHaveLength(1);
    await auth.recordAdminAction({ actor: admin.principal, action: 'check', subjectUserId: registered.principal.userId });
    const users = await auth.listUsers({ limit: 50, offset: 0 });
    expect(users.users.map((u) => u.username)).toEqual(expect.arrayContaining(['new.user', 'root.a', 'cand.a']));
    expect((await auth.listAudit({ limit: 10, offset: 0 })).records.map((r) => r.action)).toContain('check');
    expect(await auth.revokeOtherSessions(registered.sessionToken)).toBe(0);

    // Всё лежит в PostgreSQL; в файле SQLite пользователей нет.
    expect(Number((await pool.query<{ n: number }>('SELECT COUNT(*)::int AS n FROM users'))[0]?.n)).toBe(4);
    const sqlite = new DatabaseSync(databasePath);
    const hasUsers = sqlite.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'users'").get();
    if (hasUsers) expect((sqlite.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number }).n).toBe(0);
    sqlite.close();
  });

  it('keeps one active admin when two admins remove each other at once, and deletes a user with the candidate record', async () => {
    const { auth, pool } = await setup();
    const a = (await auth.login('root.a', 'password-for-tests-a'))!.principal;
    const b = (await auth.login('root.b', 'password-for-tests-b'))!.principal;
    const results = await Promise.allSettled([
      auth.setUserBlocked(b.userId, true, a),
      auth.setUserBlocked(a.userId, true, b),
    ]);
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
    expect((await auth.listUsers({ role: 'admin', blocked: false, limit: 10, offset: 0 })).total).toBe(1);

    const candidate = (await auth.login('cand.a', 'password-for-tests-c'))!.principal;
    await auth.deleteUserByAdmin(candidate.userId, results[0]?.status === 'fulfilled' ? a : b);
    expect(await auth.getUser(candidate.userId)).toBeNull();
    expect(Number((await pool.query<{ n: number }>("SELECT COUNT(*)::int AS n FROM candidates WHERE id = $1", [candidate.candidate?.id ?? ''])) [0]?.n)).toBe(0);
  });

  it('does not leave an orphan candidate card when the record next to users cannot be written', async () => {
    const { pool, databasePath, candidates } = await setup();
    const storage = createPostgresAuthStorage(pool, Buffer.alloc(32, 5));
    const failing = Object.assign(Object.create(storage.accountOps) as typeof storage.accountOps, {
      mirrorCandidate: async () => {
        throw new Error('postgres is down');
      },
    });
    const auth = new AuthService({ databasePath, candidateStore: candidates, storage: { ...storage, accountOps: failing } });
    services.push(auth);
    const admin = (await auth.login('root.a', 'password-for-tests-a'))!.principal;
    const countCards = () => {
      const sqlite = new DatabaseSync(databasePath);
      try {
        return (sqlite.prepare('SELECT COUNT(*) AS n FROM candidates').get() as { n: number }).n;
      } finally {
        sqlite.close();
      }
    };
    const before = countCards();
    const target = (await auth.listUsers({ role: 'admin', limit: 10, offset: 0 })).users.find((u) => u.username === 'root.b')!;
    await expect(auth.setUserRole(target.id, 'candidate', admin)).rejects.toThrow('postgres is down');
    expect(countCards()).toBe(before);
  });

  it('removes expired capability consents where they live (SQLite) when the login is on PostgreSQL', async () => {
    const { pool, databasePath, candidates } = await setup();
    const purged: Array<[string, number]> = [];
    const auth = new AuthService({
      databasePath,
      candidateStore: candidates,
      storage: createPostgresAuthStorage(pool, Buffer.alloc(32, 5)),
      capabilityConsentPurge: (cutoff, limit) => {
        purged.push([cutoff, limit]);
        return 0;
      },
    });
    services.push(auth);
    await auth.purgeExpiredRetention('2040-01-01T00:00:00.000Z', 50);
    expect(purged).toHaveLength(1);
    expect(purged[0]?.[1]).toBe(50);
  });
});
