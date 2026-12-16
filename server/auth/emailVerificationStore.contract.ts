/* eslint-disable max-lines-per-function -- контрактный набор: один describe со списком случаев */
import { describe, expect, it } from 'vitest';
import type { AccountEmailChangeRow, EmailVerificationStore } from './emailVerificationStore';

export interface EmailVerificationHarness {
  readonly store: EmailVerificationStore;
  /** Заводит кандидата и пользователя, на которых ссылаются строки подтверждения. */
  readonly addCandidate: (candidateId: string, userId: string) => Promise<void>;
}

const change = (candidateId: string, userId: string, attempts = 0): AccountEmailChangeRow => ({
  candidate_id: candidateId,
  user_id: userId,
  current_email: 'old@example.com',
  new_email: 'new@example.com',
  code_hash: 'hash',
  expires_at: '2026-12-16T01:00:00.000Z',
  attempts,
  last_sent_at: '2026-12-16T00:00:00.000Z',
});

/** Один контрактный набор строк подтверждения почты (B859): SQLite и PostgreSQL. */
export function describeEmailVerificationContract(label: string, setup: () => Promise<EmailVerificationHarness>): void {
  describe(`B859: подтверждение почты — хранилище (${label})`, () => {
    it('writes a pending code, reads it back, marks it sent, clears it and restores the previous row', async () => {
      const { store, addCandidate } = await setup();
      await addCandidate('c1', 'u1');
      expect(await store.read('c1')).toBeUndefined();
      await store.writePending('c1', 'h1', '2026-12-16T01:00:00.000Z');
      await store.markSent('c1', '2026-12-16T00:00:00.000Z');
      const written = await store.read('c1');
      expect(written).toMatchObject({ code_hash: 'h1', attempts: 0, last_sent_at: '2026-12-16T00:00:00.000Z', verified_at: null });
      await store.clearPending('c1');
      expect(await store.read('c1')).toMatchObject({ code_hash: null, last_sent_at: null });
      await store.restore('c1', written);
      expect(await store.read('c1')).toEqual(written);
      await store.restore('c1', undefined);
      expect(await store.read('c1')).toBeUndefined();
    });

    it('counts failed attempts atomically (two at once, capped), and confirms exactly once', async () => {
      const { store, addCandidate } = await setup();
      await addCandidate('c1', 'u1');
      expect(await store.addFailedAttempt('c1')).toBeNull();
      await store.writePending('c1', 'h1', '2026-12-16T01:00:00.000Z');
      const results = await Promise.all([store.addFailedAttempt('c1'), store.addFailedAttempt('c1')]);
      expect(results.map(Number).sort()).toEqual([1, 2]);
      for (let i = 0; i < 6; i += 1) await store.addFailedAttempt('c1');
      expect((await store.read('c1'))?.attempts).toBe(5);
      // Попытки исчерпаны: даже верный код больше не подтверждает адрес.
      expect(await store.confirm('c1', '2026-12-16T00:10:00.000Z', 'h1')).toBe(false);
      expect((await store.read('c1'))?.verified_at).toBeNull();
    });

    it('confirms once, and only with the same code, before the expiry', async () => {
      const { store, addCandidate } = await setup();
      await addCandidate('c1', 'u1');
      await store.writePending('c1', 'h1', '2026-12-16T01:00:00.000Z');
      expect(await store.confirm('c1', '2026-12-16T00:10:00.000Z', 'other')).toBe(false);
      expect(await store.confirm('c1', '2026-12-16T01:00:01.000Z', 'h1')).toBe(false);
      const confirmed = await Promise.all([
        store.confirm('c1', '2026-12-16T00:10:00.000Z', 'h1'),
        store.confirm('c1', '2026-12-16T00:11:00.000Z', 'h1'),
      ]);
      expect(confirmed.filter(Boolean)).toHaveLength(1);
      expect(await store.addFailedAttempt('c1')).toBeNull();
    });

    it('marks an address verified outright, replacing any pending code', async () => {
      const { store, addCandidate } = await setup();
      await addCandidate('c1', 'u1');
      await store.writePending('c1', 'h1', '2026-12-16T01:00:00.000Z');
      await store.markVerified('c1', '2026-12-16T00:05:00.000Z');
      expect(await store.read('c1')).toMatchObject({ code_hash: null, verified_at: '2026-12-16T00:05:00.000Z' });
    });

    it('stores, replaces and deletes a pending account email change', async () => {
      const { store, addCandidate } = await setup();
      await addCandidate('c1', 'u1');
      expect(await store.readAccountEmailChange('c1')).toBeUndefined();
      await store.writeAccountEmailChange(change('c1', 'u1'));
      await store.writeAccountEmailChange({ ...change('c1', 'u1', 2), new_email: 'newer@example.com' });
      expect(await store.readAccountEmailChange('c1')).toMatchObject({ new_email: 'newer@example.com', attempts: 2 });
      await store.deleteAccountEmailChange('c1');
      expect(await store.readAccountEmailChange('c1')).toBeUndefined();
    });
  });
}
