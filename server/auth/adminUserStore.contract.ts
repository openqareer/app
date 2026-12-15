/* eslint-disable max-lines-per-function -- контрактный набор: один describe со списком случаев */
import { describe, expect, it } from 'vitest';
import type { AdminUserStore } from './adminUserStore';
import type { AuthPrincipal, UserRole } from './authTypes';

/** Один контрактный набор управления пользователями администратором (B859): SQLite и PostgreSQL. */
export interface AdminUserSeed {
  readonly id: string;
  readonly username: string;
  readonly role: UserRole;
  readonly email?: string;
  readonly displayName?: string;
  readonly createdAt?: string;
  readonly blocked?: boolean;
}

export interface AdminUserHarness {
  readonly store: AdminUserStore;
  readonly addUser: (seed: AdminUserSeed) => Promise<void>;
  readonly addSession: (userId: string, tokenHash: string) => Promise<void>;
  readonly sessionCount: (userId: string) => Promise<number>;
  readonly passwordHash: (userId: string) => Promise<string>;
  readonly auditActions: () => Promise<string[]>;
  readonly userExists: (userId: string) => Promise<boolean>;
}

const principal = (id: string, username: string): AuthPrincipal => ({ userId: id, username, role: 'admin' }) as AuthPrincipal;
const LAST = /последн/iu;

async function twoAdmins(h: AdminUserHarness) {
  await h.addUser({ id: 'a1', username: 'root.a', role: 'admin' });
  await h.addUser({ id: 'a2', username: 'root.b', role: 'admin' });
  return { a: principal('a1', 'root.a'), b: principal('a2', 'root.b') };
}

const REMOVALS: Record<string, (h: AdminUserHarness, targetId: string, actor: AuthPrincipal) => Promise<unknown>> = {
  'смена роли': (h, id, actor) => h.store.setUserRole(id, 'candidate', actor),
  'блокировка': (h, id, actor) => h.store.setUserBlocked(id, true, actor),
  'удаление': (h, id, actor) => h.store.deleteUserByAdmin(id, actor),
};

export function describeAdminUserContract(label: string, setup: () => Promise<AdminUserHarness>): void {
  describe(`B859: управление пользователями — хранилище (${label})`, () => {
    it('lists with search, role and block filters, ordering and paging; reads one user', async () => {
      const h = await setup();
      await h.addUser({ id: 'a1', username: 'root', role: 'admin', createdAt: '2026-01-01T00:00:00.000Z' });
      await h.addUser({ id: 'c1', username: 'anna', role: 'candidate', email: 'Anna@Example.com', displayName: 'Анна', createdAt: '2026-02-01T00:00:00.000Z' });
      await h.addUser({ id: 'c2', username: 'boris', role: 'candidate', displayName: 'Борис', createdAt: '2026-03-01T00:00:00.000Z', blocked: true });
      const all = await h.store.listUsers({ limit: 10, offset: 0 });
      expect(all.total).toBe(3);
      expect(all.users.map((u) => u.id)).toEqual(['c2', 'c1', 'a1']);
      expect((await h.store.listUsers({ query: 'anna@exa', limit: 10, offset: 0 })).users.map((u) => u.id)).toEqual(['c1']);
      expect((await h.store.listUsers({ query: 'Анн', searchField: 'displayName', limit: 10, offset: 0 })).users.map((u) => u.id)).toEqual(['c1']);
      expect((await h.store.listUsers({ role: 'candidate', blocked: false, limit: 10, offset: 0 })).users.map((u) => u.id)).toEqual(['c1']);
      const page = await h.store.listUsers({ sortBy: 'created', sortDirection: 'asc', limit: 1, offset: 1 });
      expect(page.total).toBe(3);
      expect(page.users.map((u) => u.id)).toEqual(['c1']);
      expect((await h.store.getUser('c1'))?.email).toBe('Anna@Example.com');
      expect(await h.store.getUser('nobody')).toBeNull();
    });

    it('changes a role both ways, drops partner assignments, audits, and ignores the same role', async () => {
      const h = await setup();
      const { a } = await twoAdmins(h);
      await h.addUser({ id: 'c1', username: 'anna', role: 'candidate' });
      expect((await h.store.setUserRole('c1', 'CareerPartner', a)).role).toBe('CareerPartner');
      expect((await h.store.setUserRole('c1', 'CareerPartner', a)).role).toBe('CareerPartner');
      const back = await h.store.setUserRole('c1', 'candidate', a);
      expect(back.role).toBe('candidate');
      expect(back.candidateId).toEqual(expect.any(String));
      expect((await h.auditActions()).filter((x) => x === 'change_user_role')).toHaveLength(2);
      await expect(h.store.setUserRole('nobody', 'admin', a)).rejects.toThrow('Пользователь не найден.');
    });

    it('blocks and unblocks, revokes sessions on block, refuses self-block', async () => {
      const h = await setup();
      const { a } = await twoAdmins(h);
      await h.addUser({ id: 'c1', username: 'anna', role: 'candidate' });
      await h.addSession('c1', 'hash-1');
      expect((await h.store.setUserBlocked('c1', true, a)).blockedAt).toEqual(expect.any(String));
      expect(await h.sessionCount('c1')).toBe(0);
      expect((await h.store.setUserBlocked('c1', false, a)).blockedAt).toBeNull();
      await expect(h.store.setUserBlocked('a1', true, a)).rejects.toThrow('Администратор не может заблокировать сам себя.');
      expect(await h.auditActions()).toEqual(expect.arrayContaining(['block_user', 'unblock_user']));
    });

    it('updates a profile keeping unset fields, and audits', async () => {
      const h = await setup();
      const { a } = await twoAdmins(h);
      await h.addUser({ id: 'c1', username: 'anna', role: 'candidate', displayName: 'Анна' });
      const updated = await h.store.updateUserByAdmin('c1', { headline: 'QA', subscriptionTier: 'pro' }, a);
      expect(updated).toMatchObject({ displayName: 'Анна', headline: 'QA', subscriptionTier: 'pro' });
      expect(await h.auditActions()).toContain('update_user_profile');
    });

    it('resets a password: new hash, sessions revoked, short password refused', async () => {
      const h = await setup();
      const { a } = await twoAdmins(h);
      await h.addUser({ id: 'c1', username: 'anna', role: 'candidate' });
      await h.addSession('c1', 'hash-2');
      const before = await h.passwordHash('c1');
      await expect(h.store.adminSetUserPassword('c1', 'short', a)).rejects.toThrow('не менее 8');
      await h.store.adminSetUserPassword('c1', 'a-long-enough-password', a);
      expect(await h.passwordHash('c1')).not.toBe(before);
      expect(await h.sessionCount('c1')).toBe(0);
      expect(await h.auditActions()).toContain('reset_user_password');
    });

    it('deletes a user, audits it, and refuses self-delete', async () => {
      const h = await setup();
      const { a } = await twoAdmins(h);
      await h.addUser({ id: 'c1', username: 'anna', role: 'candidate' });
      await h.store.deleteUserByAdmin('c1', a);
      expect(await h.userExists('c1')).toBe(false);
      expect(await h.auditActions()).toContain('delete_user');
      await expect(h.store.deleteUserByAdmin('a1', a)).rejects.toThrow('Администратор не может удалить собственный аккаунт.');
      await expect(h.store.deleteUserByAdmin('nobody', a)).rejects.toThrow('Пользователь не найден.');
    });

    it('finds audit records by text and action, newest first', async () => {
      const h = await setup();
      const { a } = await twoAdmins(h);
      await h.addUser({ id: 'c1', username: 'anna', role: 'candidate' });
      await h.store.setUserBlocked('c1', true, a);
      await h.store.setUserBlocked('c1', false, a);
      await h.store.updateUserByAdmin('c1', { headline: 'QA' }, a);
      expect((await h.store.listAudit({ action: 'block_user', limit: 10, offset: 0 })).total).toBe(2);
      expect((await h.store.listAudit({ query: 'anna', limit: 10, offset: 0 })).total).toBe(3);
      expect((await h.store.listAudit({ limit: 1, offset: 0 })).records).toHaveLength(1);
    });

    for (const [name, remove] of Object.entries(REMOVALS)) {
      it(`${name}: два администратора снимают друг друга одновременно — один остаётся`, async () => {
        const h = await setup();
        await twoAdmins(h);
        const a = principal('a1', 'root.a');
        const b = principal('a2', 'root.b');
        const results = await Promise.allSettled([remove(h, 'a2', a), remove(h, 'a1', b)]);
        expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
        const left = await h.store.listUsers({ role: 'admin', blocked: false, limit: 10, offset: 0 });
        expect(left.total).toBe(1);
      });

      it(`${name}: запрос с уже выданными правами не снимает последнего`, async () => {
        const h = await setup();
        await twoAdmins(h);
        await remove(h, 'a2', principal('a1', 'root.a'));
        await expect(remove(h, 'a1', principal('a2', 'root.b'))).rejects.toThrow(LAST);
        expect((await h.store.listUsers({ role: 'admin', blocked: false, limit: 10, offset: 0 })).total).toBe(1);
      });
    }

    it('the last superadmin cannot change their own role; another admin may be demoted while one remains', async () => {
      const h = await setup();
      await h.addUser({ id: 'a1', username: 'root.a', role: 'admin' });
      await expect(h.store.setUserRole('a1', 'candidate', principal('a1', 'root.a'))).rejects.toThrow(
        'Последний суперадминистратор не может менять свою роль.',
      );
      await h.addUser({ id: 'a2', username: 'root.b', role: 'admin' });
      expect((await h.store.setUserRole('a2', 'CareerPartner', principal('a1', 'root.a'))).role).toBe('CareerPartner');
    });
  });
}
