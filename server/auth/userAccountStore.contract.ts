import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { AccountConflictError, type UserAccountStore } from './userAccountStore';

export interface UserAccountStoreHarness {
  readonly store: UserAccountStore;
  /** Создаёт кандидата, на которого ссылается пользователь, и возвращает его id. */
  createCandidateId(): Promise<string>;
  close(): Promise<void>;
}

const HOUR_MS = 3_600_000;

function newUser(candidateId: string, over: Partial<{ username: string; email: string | null }> = {}) {
  return {
    id: randomUUID(),
    username: over.username ?? `user_${randomUUID().slice(0, 8)}`,
    email: over.email === undefined ? null : over.email,
    displayName: null,
    passwordSalt: 'c2FsdA==',
    passwordHash: 'aGFzaA==',
    candidateId,
    timezone: null,
    now: new Date().toISOString(),
  };
}

type Case = (h: UserAccountStoreHarness) => Promise<void>;

async function seedUser(h: UserAccountStoreHarness, over: Parameters<typeof newUser>[1] = {}) {
  const user = newUser(await h.createCandidateId(), over);
  await h.store.insertRegistered(user);
  return user;
}

const lookups: Case = async (h) => {
  const user = await seedUser(h, { email: 'Anna.Test@Example.com' });
  expect((await h.store.findByUsername(user.username))?.id).toBe(user.id);
  expect((await h.store.findById(user.id))?.username).toBe(user.username);
  expect((await h.store.findByEmail('anna.test@example.com'))?.id).toBe(user.id);
  expect(await h.store.findByUsername('nobody_here')).toBeNull();
  expect(await h.store.findById(randomUUID())).toBeNull();
  expect(await h.store.findByEmail('nobody@example.com')).toBeNull();
};

const duplicates: Case = async (h) => {
  const first = await seedUser(h, { email: 'dup@example.com' });
  const sameName = newUser(await h.createCandidateId(), { username: first.username });
  await expect(h.store.insertRegistered(sameName)).rejects.toThrow();
  expect(await h.store.findByUsername(first.username)).not.toBeNull();
};

const sessionLifecycle: Case = async (h) => {
  const user = await seedUser(h);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + HOUR_MS);
  await h.store.createSession({ userId: user.id, tokenHash: 'h1', expiresAt, now });
  const found = await h.store.findSessionUser('h1', now.toISOString());
  expect(found?.user.id).toBe(user.id);
  expect(found?.impersonatedBy).toBeNull();
  const later = new Date(now.getTime() + 2 * HOUR_MS);
  expect(await h.store.findSessionUser('h1', later.toISOString())).toBeNull();
  await h.store.slideSession('h1', now.toISOString(), new Date(later.getTime() + HOUR_MS).toISOString());
  expect((await h.store.findSessionUser('h1', later.toISOString()))?.user.id).toBe(user.id);
  await h.store.deleteSession('h1');
  expect(await h.store.findSessionUser('h1', now.toISOString())).toBeNull();
};

const sameDeviceReplaces: Case = async (h) => {
  const user = await seedUser(h);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + HOUR_MS);
  const clientDeviceId = '123e4567-e89b-42d3-a456-426614174000';
  await h.store.createSession({ userId: user.id, tokenHash: 'a1', expiresAt, now, clientDeviceId });
  await h.store.createSession({ userId: user.id, tokenHash: 'a2', expiresAt, now, clientDeviceId });
  expect(await h.store.findSessionUser('a1', now.toISOString())).toBeNull();
  expect((await h.store.findSessionUser('a2', now.toISOString()))?.user.id).toBe(user.id);
};

const impersonation: Case = async (h) => {
  const user = await seedUser(h);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + HOUR_MS);
  await h.store.createSession({ userId: user.id, tokenHash: 'imp', expiresAt, now, impersonatedBy: 'admin-1' });
  expect((await h.store.findSessionUser('imp', now.toISOString()))?.impersonatedBy).toBe('admin-1');
};

const blocked: Case = async (h) => {
  const user = await seedUser(h);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + HOUR_MS);
  await h.store.createSession({ userId: user.id, tokenHash: 'blk', expiresAt, now });
  await h.store.setBlocked(user.id, now.toISOString());
  expect(await h.store.findSessionUser('blk', now.toISOString())).toBeNull();
  expect((await h.store.findById(user.id))?.blocked_at).not.toBeNull();
};

const concurrentSameEmail: Case = async (h) => {
  const a = newUser(await h.createCandidateId(), { email: 'race@example.com' });
  const b = newUser(await h.createCandidateId(), { email: 'race@example.com' });
  const results = await Promise.allSettled([h.store.createAccount(a, null), h.store.createAccount(b, null)]);
  expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  const rejected = results.find((r) => r.status === 'rejected');
  const reason = rejected && rejected.status === 'rejected' ? rejected.reason : null;
  expect(reason).toBeInstanceOf(AccountConflictError);
  expect((reason as AccountConflictError).field).toBe('email');
};

const concurrentSameUsername: Case = async (h) => {
  const name = `race_${randomUUID().slice(0, 8)}`;
  const a = newUser(await h.createCandidateId(), { username: name });
  const b = newUser(await h.createCandidateId(), { username: name });
  const results = await Promise.allSettled([h.store.createAccount(a, null), h.store.createAccount(b, null)]);
  expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
  const rejected = results.find((r) => r.status === 'rejected');
  expect(rejected && rejected.status === 'rejected' && (rejected.reason as AccountConflictError).field).toBe('username');
};

const verificationIsAtomic: Case = async (h) => {
  const taken = await seedUser(h, { email: 'first@example.com' });
  const loser = newUser(await h.createCandidateId(), { email: taken.email });
  const write = { kind: 'verified', candidateId: loser.candidateId, verifiedAt: new Date().toISOString() } as const;
  await expect(h.store.createAccount(loser, write)).rejects.toBeInstanceOf(AccountConflictError);
  expect(await h.store.readVerification(loser.candidateId)).toBeNull();
  const winner = newUser(await h.createCandidateId(), { email: 'second@example.com' });
  await h.store.createAccount(winner, { ...write, candidateId: winner.candidateId });
  expect((await h.store.readVerification(winner.candidateId))?.verified).toBe(true);
};

const CASES: ReadonlyArray<readonly [string, Case]> = [
  ['находит пользователя по имени, id и почте; чужого нет', lookups],
  ['занятое имя не вставляется дважды', duplicates],
  ['сессия: выдача, поиск по хэшу, продление, удаление', sessionLifecycle],
  ['новая сессия с того же устройства заменяет прежнюю', sameDeviceReplaces],
  ['сессия, открытая администратором, помнит администратора', impersonation],
  ['заблокированного пользователя по сессии не находит', blocked],
  ['две одновременные регистрации с одной почтой: одна проходит, вторая «занято»', concurrentSameEmail],
  ['две одновременные регистрации с одним именем: одна проходит, вторая «занято»', concurrentSameUsername],
  ['учётка и строка подтверждения почты пишутся вместе или не пишутся', verificationIsAtomic],
];

/** Один набор проверок для любой реализации хранилища входа (SQLite сейчас, PostgreSQL в PR 5). */
export function describeUserAccountStoreContract(
  name: string,
  open: () => Promise<UserAccountStoreHarness>,
): void {
  describe(`UserAccountStore: ${name}`, () => {
    for (const [title, run] of CASES) {
      it(title, async () => {
        const harness = await open();
        try {
          await run(harness);
        } finally {
          await harness.close();
        }
      });
    }
  });
}
