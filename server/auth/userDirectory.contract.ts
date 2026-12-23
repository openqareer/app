import { describe, expect, it } from 'vitest';
import type { UserDirectory } from './userDirectory';

export interface UserDirectoryHarness {
  readonly directory: UserDirectory;
  readonly addUser: (user: { id: string; username: string; candidateId?: string; isTest?: boolean }) => Promise<void>;
  readonly removeUser: (id: string) => Promise<void>;
  /** Заявка на смену почты и один ключ входа пользователя. */
  readonly addAccountData: (userId: string, candidateId: string) => Promise<void>;
}

/** B859: один набор проверок чтения пользователей на обеих базах. */
export const AT = '2026-12-16T00:00:00.000Z';

export function describeUserDirectoryContract(name: string, setup: () => Promise<UserDirectoryHarness>): void {
  describe(`B859: UserDirectory (${name})`, () => {
    it('одним запросом отдаёт пользователей набора кандидатов; кандидата без пользователя нет', async () => {
      const { directory, addUser } = await setup();
      await addUser({ id: 'u1', username: 'anna', candidateId: 'c1' });
      await addUser({ id: 'u2', username: 'boris', candidateId: 'c2' });
      const found = await directory.usersOfCandidates(['c1', 'c2', 'c-gone']);
      expect([...found.keys()].sort()).toEqual(['c1', 'c2']);
      expect(found.get('c1')).toEqual({ userId: 'u1', username: 'anna', candidateId: 'c1', role: 'candidate' });
      expect((await directory.usersOfCandidates([])).size).toBe(0);
    });

    it('удалённый пользователь пропадает со следующего чтения: ничего не кэшируется', async () => {
      const { directory, addUser, removeUser } = await setup();
      await addUser({ id: 'u1', username: 'anna', candidateId: 'c1' });
      expect((await directory.usersOfCandidates(['c1'])).size).toBe(1);
      await removeUser('u1');
      expect((await directory.usersOfCandidates(['c1'])).size).toBe(0);
    });

    it('отдаёт для выгрузки запись пользователя, заявку на смену почты и ключи входа без секретов', async () => {
      const { directory, addUser, addAccountData } = await setup();
      await addUser({ id: 'u1', username: 'anna', candidateId: 'c1' });
      await addAccountData('u1', 'c1');
      expect(await directory.exportIdentity('c1')).toEqual({
        userId: 'u1',
        user: { username: 'anna', interfaceLanguage: null, createdAt: AT, updatedAt: AT },
        pendingEmailChange: { currentEmail: 'a@example.com', newEmail: 'b@example.com', expiresAt: AT, lastSentAt: AT },
        passkeys: [{ deviceLabel: 'Mac', createdAt: AT, lastUsedAt: null }],
      });
      expect(await directory.exportIdentity('c-gone')).toBeNull();
    });

    it('находит по имени входа и по id пользователя, называет тестовых кандидатов', async () => {
      const { directory, addUser } = await setup();
      await addUser({ id: 'u1', username: 'anna', candidateId: 'c1' });
      await addUser({ id: 'u2', username: 'qa', candidateId: 'c2', isTest: true });
      await addUser({ id: 'a1', username: 'root' });
      expect((await directory.userByUsername('anna'))?.candidateId).toBe('c1');
      expect(await directory.userByUsername('nobody')).toBeUndefined();
      expect(await directory.candidateIdOfUser('u2')).toBe('c2');
      expect(await directory.candidateIdOfUser('a1')).toBeUndefined();
      expect([...(await directory.testCandidateIds())]).toEqual(['c2']);
    });
  });
}
