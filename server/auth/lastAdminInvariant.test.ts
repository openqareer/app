import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { AuthService } from './authService';
import type { AuthPrincipal } from './authTypes';

/**
 * B859: «последний действующий администратор» проверялся только при самоснятии. Два администратора,
 * снимающие друг друга (запросы приходят с уже выданными правами), оставляли систему без админа.
 */
const directories: string[] = [];
afterEach(() => directories.splice(0).forEach((directory) => rmSync(directory, { recursive: true, force: true })));

async function setup() {
  const directory = mkdtempSync(join(tmpdir(), 'openqareer-last-admin-'));
  directories.push(directory);
  const databasePath = join(directory, 'app.db');
  const candidates = new SqliteCandidateStore({ databasePath, encryptionKey: Buffer.alloc(32, 8) });
  const auth = new AuthService({ databasePath, candidateStore: candidates });
  await auth.seedAccounts(
    [
      { username: 'root.a', password: 'password-for-tests-a', role: 'admin' },
      { username: 'root.b', password: 'password-for-tests-b', role: 'admin' },
    ],
    candidates,
  );
  const a = (await auth.login('root.a', 'password-for-tests-a'))!.principal;
  const b = (await auth.login('root.b', 'password-for-tests-b'))!.principal;
  const activeAdmins = async () =>
    (await auth.listUsers({ role: 'admin', blocked: false, limit: 50, offset: 0 })).total;
  return { auth, a, b, activeAdmins };
}

type Setup = Awaited<ReturnType<typeof setup>>;
const operations: Record<string, (s: Setup, target: AuthPrincipal, actor: AuthPrincipal) => Promise<unknown>> = {
  'смена роли': (s, target, actor) => s.auth.setUserRole(target.userId, 'candidate', actor),
  'блокировка': (s, target, actor) => s.auth.setUserBlocked(target.userId, true, actor),
  'удаление': (s, target, actor) => s.auth.deleteUserByAdmin(target.userId, actor),
};

describe('B859: после снятия администратора остаётся хотя бы один действующий', () => {
  for (const [name, operation] of Object.entries(operations)) {
    it(`${name}: два администратора снимают друг друга одновременно`, async () => {
      const s = await setup();
      const results = await Promise.allSettled([operation(s, s.b, s.a), operation(s, s.a, s.b)]);
      expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
      expect(await s.activeAdmins()).toBe(1);
      s.auth.close();
    });

    it(`${name}: второй запрос с уже выданными правами отклоняется, администратор остаётся`, async () => {
      const s = await setup();
      await operation(s, s.b, s.a);
      await expect(operation(s, s.a, s.b)).rejects.toThrow(/последн/iu);
      expect(await s.activeAdmins()).toBe(1);
      s.auth.close();
    });
  }
});
