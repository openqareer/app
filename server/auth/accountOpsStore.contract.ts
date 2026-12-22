/* eslint-disable max-lines-per-function -- контрактный набор: один describe со списком случаев */
import { describe, expect, it } from 'vitest';
import type { AccountOpsStore } from './accountOpsStore';

export interface OpsUserSeed {
  readonly id: string;
  readonly username: string;
  readonly candidateId?: string;
  readonly email?: string;
  readonly timezone?: string;
  readonly blocked?: boolean;
  readonly createdAt?: string;
}

export interface OpsSessionSeed {
  readonly tokenHash: string;
  readonly userId: string;
  readonly deviceIdHash?: string;
  readonly impersonatedBy?: string;
  readonly lastSeenAt?: string;
  readonly expiresAt?: string;
}

export interface AccountOpsHarness {
  readonly store: AccountOpsStore;
  readonly addUser: (seed: OpsUserSeed) => Promise<void>;
  readonly addSession: (seed: OpsSessionSeed) => Promise<void>;
  readonly userBy: (id: string) => Promise<Record<string, unknown> | null>;
  readonly sessionHashes: (userId: string) => Promise<string[]>;
  readonly auditActions: () => Promise<string[]>;
}

const NOW = '2026-12-16T00:00:00.000Z';

/** Один контрактный набор остальных записей входа (B859): SQLite и PostgreSQL. */
export function describeAccountOpsContract(label: string, setup: () => Promise<AccountOpsHarness>): void {
  describe(`B859: сессии, профиль, согласия и журнал входа (${label})`, () => {
    it('seeds a test account, then rewrites its password keeping id and creation time', async () => {
      const { store, userBy } = await setup();
      const seed = { id: 'u1', username: 'seed.user', role: 'admin' as const, passwordSalt: 's1', passwordHash: 'h1', candidateId: null, createdAt: '2026-01-01T00:00:00.000Z', now: '2026-02-01T00:00:00.000Z' };
      await store.upsertSeedAccount(seed);
      await store.upsertSeedAccount({ ...seed, passwordHash: 'h2', now: '2026-03-01T00:00:00.000Z' });
      const row = await userBy('u1');
      expect(row).toMatchObject({ password_hash: 'h2', created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-03-01T00:00:00.000Z' });
      expect(Number(row?.is_test)).toBe(1);
    });

    it('lists live sessions newest first, labels and records the address once, never for impersonation', async () => {
      const { store, addUser, addSession } = await setup();
      await addUser({ id: 'u1', username: 'anna' });
      await addSession({ tokenHash: 'old', userId: 'u1', lastSeenAt: '2026-12-01T00:00:00.000Z' });
      await addSession({ tokenHash: 'new', userId: 'u1', lastSeenAt: '2026-12-10T00:00:00.000Z' });
      await addSession({ tokenHash: 'dead', userId: 'u1', expiresAt: '2020-01-01T00:00:00.000Z' });
      await addSession({ tokenHash: 'imp', userId: 'u1', impersonatedBy: 'a1', lastSeenAt: '2026-11-01T00:00:00.000Z' });
      expect((await store.listSessions('u1', NOW)).map((s) => s.token_hash)).toEqual(['new', 'old', 'imp']);
      await store.labelSession('new', 'Chrome на Mac');
      await store.labelSession('new', 'другое');
      await store.recordSessionIp('new', '203.0.113.5');
      await store.recordSessionIp('new', '203.0.113.9');
      await store.recordSessionIp('imp', '203.0.113.7');
      const rows = await store.listSessions('u1', NOW);
      expect(rows.find((s) => s.token_hash === 'new')).toMatchObject({ device_label: 'Chrome на Mac', ip: '203.0.113.5' });
      expect(rows.find((s) => s.token_hash === 'imp')?.ip ?? null).toBeNull();
    });

    it('revokes other sessions, one session by id, the current one never, and a candidate’s all', async () => {
      const { store, addUser, addSession, sessionHashes } = await setup();
      await addUser({ id: 'u1', username: 'anna', candidateId: 'cand-1' });
      await addUser({ id: 'u2', username: 'boris', candidateId: 'cand-2' });
      const hash = (c: string) => c.repeat(64);
      await addSession({ tokenHash: hash('a'), userId: 'u1', deviceIdHash: 'dev-1' });
      await addSession({ tokenHash: hash('b'), userId: 'u1' });
      await addSession({ tokenHash: hash('c'), userId: 'u1', deviceIdHash: 'dev-2' });
      await addSession({ tokenHash: hash('d'), userId: 'u2' });
      expect(await store.revokeAccountSession('u1', hash('b'), hash('b').slice(0, 16), NOW)).toBe('current');
      expect(await store.revokeAccountSession('u1', hash('b'), 'zzzzzzzzzzzzzzzz', NOW)).toBe('not_found');
      expect(await store.revokeAccountSession('u1', hash('b'), hash('a').slice(0, 16), NOW)).toBe('revoked');
      expect(await sessionHashes('u1')).toEqual([hash('b'), hash('c')]);
      expect(await store.revokeOtherSessions('u1', hash('b'))).toBe(1);
      expect(await store.revokeCandidateSessions('cand-1')).toBe(1);
      expect(await sessionHashes('u1')).toEqual([]);
      expect(await sessionHashes('u2')).toEqual([hash('d')]);
    });

    it('updates the profile and reads timezone and contact of a candidate (blocked or without email excluded)', async () => {
      const { store, addUser, userBy } = await setup();
      await addUser({ id: 'u1', username: 'anna', candidateId: 'cand-1', timezone: 'Europe/Moscow' });
      await store.updateProfile('u1', { email: 'Anna@Example.com', displayName: 'Анна', headline: 'QA', location: 'Москва', workMode: 'remote', timezone: 'Asia/Almaty', now: NOW });
      expect(await userBy('u1')).toMatchObject({ email: 'Anna@Example.com', display_name: 'Анна', headline: 'QA', work_mode: 'remote', timezone: 'Asia/Almaty', profile_updated_at: NOW });
      expect(await store.candidateTimezone('cand-1')).toBe('Asia/Almaty');
      expect(await store.candidateTimezone('nobody')).toBeNull();
      expect(await store.candidateLanguage('cand-1')).toEqual({ username: 'anna', interfaceLanguage: null });
      await store.saveInterfaceLanguage('u1', 'de', NOW);
      expect(await store.candidateLanguage('cand-1')).toEqual({ username: 'anna', interfaceLanguage: 'de' });
      expect(await store.candidateLanguage('nobody')).toBeNull();
      expect(await store.candidateContact('cand-1')).toMatchObject({ candidate_id: 'cand-1', email: 'Anna@Example.com', role: 'candidate' });
      await addUser({ id: 'u2', username: 'blocked', candidateId: 'cand-2', email: 'b@example.com', blocked: true });
      await addUser({ id: 'u3', username: 'noemail', candidateId: 'cand-3' });
      expect(await store.candidateContact('cand-2')).toBeNull();
      expect(await store.candidateContact('cand-3')).toBeNull();
    });

    it('B845: язык интерфейса пуст до выбора, пишется отдельно и правкой профиля не стирается', async () => {
      const { store, addUser, userBy } = await setup();
      await addUser({ id: 'u1', username: 'anna', candidateId: 'cand-1' });
      await addUser({ id: 'u2', username: 'boris', candidateId: 'cand-2' });
      expect((await userBy('u1'))?.interface_language).toBeNull();
      await store.saveInterfaceLanguage('u1', 'en', NOW);
      await store.updateProfile('u1', { email: null, displayName: 'Анна', headline: null, location: null, workMode: null, timezone: null, now: NOW });
      expect(await userBy('u1')).toMatchObject({ interface_language: 'en', display_name: 'Анна' });
      expect((await userBy('u2'))?.interface_language).toBeNull();
      await store.saveInterfaceLanguage('u2', 'pt-BR', NOW);
      expect((await userBy('u2'))?.interface_language).toBe('pt-BR');
    });

    it('ставит дату конца договора по карточке кандидата только его пользователю и только один раз', async () => {
      const { store, addUser } = await setup();
      await addUser({ id: 'u1', username: 'anna', candidateId: 'cand-1' });
      await addUser({ id: 'u2', username: 'boris', candidateId: 'cand-2' });
      for (const userId of ['u1', 'u2']) await store.recordConsent({ userId, versionId: 'v1', documents: ['terms'], acceptedAt: NOW });
      await store.stampContractEndByCandidate('cand-1', NOW);
      await store.stampContractEndByCandidate('cand-1', '2027-01-01T00:00:00.000Z');
      expect((await store.listConsents('u1'))[0]?.contractEndedAt).toBe(NOW);
      expect((await store.listConsents('u2'))[0]?.contractEndedAt).toBeNull();
    });

    it('снимает дату конца договора у вернувшегося аккаунта, не трогая чужую', async () => {
      const { store, addUser } = await setup();
      await addUser({ id: 'u1', username: 'anna', candidateId: 'cand-1' });
      await addUser({ id: 'u2', username: 'boris', candidateId: 'cand-2' });
      for (const userId of ['u1', 'u2']) await store.recordConsent({ userId, versionId: 'v1', documents: ['terms'], acceptedAt: NOW });
      await store.stampContractEndByCandidate('cand-1', NOW);
      await store.stampContractEndByCandidate('cand-2', NOW);
      await store.clearContractEndByCandidate('cand-1');
      expect((await store.listConsents('u1'))[0]?.contractEndedAt).toBeNull();
      expect((await store.listConsents('u2'))[0]?.contractEndedAt).toBe(NOW);
    });

    it('records consents, lists them oldest first, stamps the contract end once; keeps a damaged list readable', async () => {
      const { store } = await setup();
      await store.recordConsent({ userId: 'u1', versionId: 'v2', documents: ['terms', 'privacy'], acceptedAt: '2026-02-01T00:00:00.000Z' });
      await store.recordConsent({ userId: 'u1', versionId: 'v1', documents: ['terms'], acceptedAt: '2026-01-01T00:00:00.000Z', contractEndedAt: '2026-06-01T00:00:00.000Z' });
      await store.stampContractEnd('u1', '2026-12-01T00:00:00.000Z');
      await store.stampContractEnd('u1', '2027-01-01T00:00:00.000Z');
      expect(await store.listConsents('u1')).toEqual([
        { versionId: 'v1', documents: ['terms'], acceptedAt: '2026-01-01T00:00:00.000Z', contractEndedAt: '2026-06-01T00:00:00.000Z' },
        { versionId: 'v2', documents: ['terms', 'privacy'], acceptedAt: '2026-02-01T00:00:00.000Z', contractEndedAt: '2026-12-01T00:00:00.000Z' },
      ]);
      expect(await store.listConsents('nobody')).toEqual([]);
    });

    it('purges consents three years after the contract ended and audit older than the published term, not before', async () => {
      const { store, addUser, auditActions } = await setup();
      await addUser({ id: 'u1', username: 'anna' });
      await store.recordConsent({ userId: 'u1', versionId: 'v1', documents: ['terms'], contractEndedAt: '2026-06-01T00:00:00.000Z' });
      await store.recordConsent({ userId: 'u1', versionId: 'v2', documents: ['terms'] });
      await store.recordConsent({ userId: 'gone', versionId: 'v1', documents: ['terms'], acceptedAt: '2026-01-01T00:00:00.000Z' });
      await store.recordAudit({ actorUserId: 'a1', actorUsername: 'root', action: 'check' });
      expect(await store.purgeExpiredRetention('2027-01-01T00:00:00.000Z', 500)).toEqual({ consents: 0, securityLog: 0 });
      expect(await store.listConsents('u1')).toHaveLength(2);
      const swept = await store.purgeExpiredRetention('2040-01-01T00:00:00.000Z', 500);
      expect(swept.consents).toBe(2);
      expect(swept.securityLog).toBe(1);
      expect(await auditActions()).toEqual([]);
      expect(await store.listConsents('u1')).toHaveLength(1);
    });

    it('writes the admin audit', async () => {
      const { store, auditActions } = await setup();
      await store.recordAudit({ actorUserId: 'a1', actorUsername: 'root', action: 'impersonate_user', subjectUserId: 'u1', subjectUsername: 'anna', detail: 'x' });
      await store.recordAudit({ actorUserId: 'a1', actorUsername: 'root', action: 'edit_company' });
      expect(await auditActions()).toEqual(['edit_company', 'impersonate_user']);
    });
  });
}
