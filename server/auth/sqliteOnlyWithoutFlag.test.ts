import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { AuthService } from './authService';

/**
 * B859, прод на SQLite: пока флага нет, вход целиком живёт в базе SQLite. Ни одна запись не уходит в
 * PostgreSQL, ни один пул к ней не создаётся, и половинных записей в двух базах быть не может.
 */
const pgPoolSpy = vi.hoisted(() => vi.fn());
vi.mock('../data/postgres/usersPostgresPool', () => ({ usersPostgresPoolFor: pgPoolSpy }));

const directories: string[] = [];
afterEach(() => directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true })));

describe('B859: без флага весь вход на SQLite', () => {
  it('writes accounts, sessions, profile, consents and audit into the SQLite file only', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'openqareer-sqlite-only-'));
    directories.push(directory);
    const databasePath = join(directory, 'app.db');
    const candidates = new SqliteCandidateStore({ databasePath, encryptionKey: Buffer.alloc(32, 8) });
    const auth = new AuthService({ databasePath, candidateStore: candidates });
    await auth.seedAccounts(
      [
        { username: 'root.a', password: 'password-for-tests-a', role: 'admin' },
        { username: 'cand.a', password: 'password-for-tests-c', role: 'candidate' },
      ],
      candidates,
    );
    const admin = (await auth.login('root.a', 'password-for-tests-a'))!;
    const candidate = (await auth.login('cand.a', 'password-for-tests-c'))!;
    await auth.updateAccount(candidate.sessionToken, { headline: 'QA' });
    await auth.recordLegalConsent({ userId: candidate.principal.userId, versionId: 'v1', documents: ['terms'] });
    await auth.recordAdminAction({ actor: admin.principal, action: 'check', subjectUserId: candidate.principal.userId });
    await auth.setUserBlocked(candidate.principal.userId, true, admin.principal);
    await auth.impersonateUser(admin.principal.userId, admin.principal).catch(() => undefined);
    auth.close();
    candidates.close?.();

    const database = new DatabaseSync(databasePath);
    const count = (sql: string) => (database.prepare(sql).get() as { n: number }).n;
    expect(count("SELECT COUNT(*) AS n FROM users WHERE headline = 'QA'")).toBe(1);
    expect(count('SELECT COUNT(*) AS n FROM legal_consents')).toBe(1);
    expect(count("SELECT COUNT(*) AS n FROM admin_audit WHERE action IN ('check', 'block_user')")).toBe(2);
    expect(count('SELECT COUNT(*) AS n FROM sessions')).toBeGreaterThanOrEqual(1);
    database.close();
    expect(pgPoolSpy).not.toHaveBeenCalled();
  });
});
