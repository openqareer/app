/* eslint-disable max-lines-per-function -- контрактный набор: один describe со списком случаев */
import { describe, expect, it } from 'vitest';
import type { AdminAccessStore } from './adminAccessStore';
import type { AuthPrincipal, UserRole } from './authTypes';

/** Один контрактный набор админ-доступа (B859): SQLite и PostgreSQL проходят одни и те же проверки. */
export interface AdminUserSeed {
  readonly id: string;
  readonly username: string;
  /** Роль как её видит вход: `candidate`, `admin` или `CareerPartner` (подмена роли хранится отдельно). */
  readonly role: UserRole;
  readonly blocked?: boolean;
}

export interface AdminAccessHarness {
  readonly store: AdminAccessStore;
  readonly addUser: (seed: AdminUserSeed) => Promise<void>;
  /** Блокирует пользователя после закрепления (в обход службы): проверка снятия закрепления. */
  readonly blockUser: (userId: string) => Promise<void>;
  /** Записи журнала администратора по действию. */
  readonly auditActions: () => Promise<string[]>;
}

const principal = (id: string, username: string): AuthPrincipal => ({ userId: id, username, role: 'admin' }) as AuthPrincipal;

export function describeAdminAccessContract(label: string, setup: () => Promise<AdminAccessHarness>): void {
  describe(`B859: админ-доступ — хранилище (${label})`, () => {
    it('shows no snapshot for a missing user and the role defaults for an admin', async () => {
      const { store, addUser } = await setup();
      expect(await store.getAdminPermissionSnapshot('nobody')).toBeNull();
      await addUser({ id: 'a1', username: 'root', role: 'admin' });
      const snapshot = await store.getAdminPermissionSnapshot('a1');
      expect(snapshot?.role).toBe('admin');
      expect(snapshot?.permissions).toEqual({
        can_view_candidates: true,
        can_edit_campaigns: true,
        can_manage_pool: true,
        can_view_audit: true,
      });
    });

    it('changes a permission, keeps only real overrides, audits it, and ignores a no-op', async () => {
      const { store, addUser, auditActions } = await setup();
      await addUser({ id: 'a1', username: 'root', role: 'admin' });
      await addUser({ id: 'p1', username: 'partner', role: 'CareerPartner' });
      const actor = principal('a1', 'root');
      const changed = await store.setAdminPermission('p1', 'can_manage_pool', true, actor);
      expect(changed.permissions.can_manage_pool).toBe(true);
      expect(changed.overrides).toEqual({ can_manage_pool: true });
      await store.setAdminPermission('p1', 'can_manage_pool', true, actor);
      expect(await auditActions()).toEqual(['change_user_permission']);
      const back = await store.setAdminPermission('p1', 'can_manage_pool', false, actor);
      expect(back.overrides).toEqual({});
    });

    it('refuses a non-admin actor and a missing user', async () => {
      const { store, addUser } = await setup();
      await addUser({ id: 'a1', username: 'root', role: 'admin' });
      await expect(
        store.setAdminPermission('a1', 'can_view_audit', false, { ...principal('p1', 'partner'), role: 'CareerPartner' } as AuthPrincipal),
      ).rejects.toThrow('Недостаточно прав.');
      await expect(store.setAdminPermission('nobody', 'can_view_audit', false, principal('a1', 'root'))).rejects.toThrow(
        'Пользователь не найден.',
      );
    });

    it('the last superadmin cannot change their own permissions, even with two requests at once', async () => {
      const { store, addUser } = await setup();
      await addUser({ id: 'a1', username: 'root', role: 'admin' });
      const actor = principal('a1', 'root');
      const results = await Promise.allSettled([
        store.setAdminPermission('a1', 'can_view_audit', false, actor),
        store.setAdminPermission('a1', 'can_manage_pool', false, actor),
      ]);
      expect(results.every((r) => r.status === 'rejected')).toBe(true);
      expect((await store.getAdminPermissionSnapshot('a1'))?.overrides).toEqual({});
    });

    it('two different permissions changed at once are both kept', async () => {
      const { store, addUser } = await setup();
      await addUser({ id: 'a1', username: 'root', role: 'admin' });
      await addUser({ id: 'a2', username: 'second', role: 'admin' });
      const actor = principal('a1', 'root');
      await Promise.all([
        store.setAdminPermission('a2', 'can_view_audit', false, actor),
        store.setAdminPermission('a2', 'can_manage_pool', false, actor),
      ]);
      expect((await store.getAdminPermissionSnapshot('a2'))?.overrides).toEqual({
        can_view_audit: false,
        can_manage_pool: false,
      });
    });

    it('assigns a candidate to a partner once, lists and reads it, removes it, and audits both', async () => {
      const { store, addUser, auditActions } = await setup();
      await addUser({ id: 'a1', username: 'root', role: 'admin' });
      await addUser({ id: 'p1', username: 'partner', role: 'CareerPartner' });
      await addUser({ id: 'c1', username: 'cand-b', role: 'candidate' });
      await addUser({ id: 'c2', username: 'cand-a', role: 'candidate' });
      const actor = principal('a1', 'root');
      expect(await store.assignCandidateToPartner('p1', 'c1', actor)).toBe(true);
      expect(await store.assignCandidateToPartner('p1', 'c1', actor)).toBe(false);
      await store.assignCandidateToPartner('p1', 'c2', actor);
      const page = await store.listCareerPartnerCandidates('p1', 1, 0);
      expect(page.total).toBe(2);
      expect(page.items).toHaveLength(1);
      expect(page.nextOffset).toBe(1);
      expect(page.items[0]?.userId).toBe('c2');
      expect((await store.getAssignedCareerPartnerCandidate('p1', 'c1'))?.candidateId).toBe('cand-id-c1');
      expect(await store.removeCandidateFromPartner('p1', 'c1', actor)).toBe(true);
      expect(await store.removeCandidateFromPartner('p1', 'c1', actor)).toBe(false);
      expect(await store.getAssignedCareerPartnerCandidate('p1', 'c1')).toBeNull();
      expect((await auditActions()).sort()).toEqual([
        'assign_candidate_to_partner',
        'assign_candidate_to_partner',
        'unassign_candidate_from_partner',
      ]);
    });

    it('removes an assignment even when the partner or the candidate is blocked (only the row is required)', async () => {
      const { store, addUser, blockUser, auditActions } = await setup();
      await addUser({ id: 'a1', username: 'root', role: 'admin' });
      await addUser({ id: 'p1', username: 'partner', role: 'CareerPartner' });
      await addUser({ id: 'c1', username: 'cand-1', role: 'candidate' });
      await addUser({ id: 'c2', username: 'cand-2', role: 'candidate' });
      const actor = principal('a1', 'root');
      await store.assignCandidateToPartner('p1', 'c1', actor);
      await store.assignCandidateToPartner('p1', 'c2', actor);
      await blockUser('c1');
      expect(await store.removeCandidateFromPartner('p1', 'c1', actor)).toBe(true);
      await blockUser('p1');
      expect(await store.removeCandidateFromPartner('p1', 'c2', actor)).toBe(true);
      expect(await store.removeCandidateFromPartner('p1', 'c2', actor)).toBe(false);
      expect((await auditActions()).filter((a) => a === 'unassign_candidate_from_partner')).toHaveLength(2);
    });

    it('does not assign to a non-partner, a blocked candidate or a missing user', async () => {
      const { store, addUser } = await setup();
      await addUser({ id: 'a1', username: 'root', role: 'admin' });
      await addUser({ id: 'p1', username: 'partner', role: 'CareerPartner' });
      await addUser({ id: 'c1', username: 'cand', role: 'candidate', blocked: true });
      const actor = principal('a1', 'root');
      await expect(store.assignCandidateToPartner('p1', 'c1', actor)).rejects.toThrow('Партнёр или кандидат не найден.');
      await expect(store.assignCandidateToPartner('a1', 'c1', actor)).rejects.toThrow('Партнёр или кандидат не найден.');
      await expect(store.assignCandidateToPartner('p1', 'nobody', actor)).rejects.toThrow('Партнёр или кандидат не найден.');
    });

    it('one assignment is made once when two requests arrive together', async () => {
      const { store, addUser, auditActions } = await setup();
      await addUser({ id: 'a1', username: 'root', role: 'admin' });
      await addUser({ id: 'p1', username: 'partner', role: 'CareerPartner' });
      await addUser({ id: 'c1', username: 'cand', role: 'candidate' });
      const actor = principal('a1', 'root');
      const results = await Promise.all([
        store.assignCandidateToPartner('p1', 'c1', actor),
        store.assignCandidateToPartner('p1', 'c1', actor),
      ]);
      expect(results.filter(Boolean)).toHaveLength(1);
      expect(await auditActions()).toEqual(['assign_candidate_to_partner']);
    });
  });
}
