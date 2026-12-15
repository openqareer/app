/* eslint-disable max-lines-per-function -- контрактный набор: один describe со списком случаев */
import { describe, expect, it } from 'vitest';
import type { NewPasskey, PasskeyStore } from './passkeyStore';

/** Один контрактный набор хранения ключей доступа (B859). Пользователи `u1` (имя `one`) и `u2` уже есть. */
export interface PasskeyHarness {
  readonly store: PasskeyStore;
}

const T0 = new Date('2026-11-20T10:00:00.000Z');
const later = (seconds: number) => new Date(T0.getTime() + seconds * 1000);
const key = (credentialId: string, label = 'MacBook'): NewPasskey => ({
  credentialId,
  publicKey: new Uint8Array([1, 2, 3, 250]),
  signCount: 4,
  transports: ['internal'],
  backedUp: false,
  deviceLabel: label,
});

export function describePasskeyContract(label: string, setup: () => Promise<PasskeyHarness>): void {
  describe(`B755/B859: ключи доступа — хранилище (${label})`, () => {
    it('a challenge is given once, only for its purpose, and expires in 5 minutes', async () => {
      const { store } = await setup();
      const token = await store.createChallenge('register', 'u1', 'abc', T0);
      expect(await store.takeChallenge('oqp_nope', 'register', T0)).toBeNull();
      expect(await store.takeChallenge(token, 'login', later(1))).toBeNull();
      // Чужое назначение уже погасило вызов.
      expect(await store.takeChallenge(token, 'register', later(2))).toBeNull();
      const second = await store.createChallenge('register', 'u1', 'def', T0);
      expect(await store.takeChallenge(second, 'register', later(2))).toEqual({ userId: 'u1', challenge: 'def' });
      expect(await store.takeChallenge(second, 'register', later(3))).toBeNull();
      const expired = await store.createChallenge('login', null, 'ghi', T0);
      expect(await store.takeChallenge(expired, 'login', later(5 * 60 + 1))).toBeNull();
    });

    it('one challenge is taken once when two requests arrive together', async () => {
      const { store } = await setup();
      const token = await store.createChallenge('login', null, 'race', T0);
      const results = await Promise.all([
        store.takeChallenge(token, 'login', later(1)),
        store.takeChallenge(token, 'login', later(1)),
      ]);
      expect(results.filter(Boolean)).toHaveLength(1);
    });

    it('adds a key once per credential, lists own keys only, never the key itself', async () => {
      const { store } = await setup();
      const id = await store.add('u1', key('cred-1'), T0);
      expect(id).toEqual(expect.any(String));
      expect(await store.add('u2', key('cred-1'), T0)).toBeNull();
      await store.add('u2', key('cred-2', 'iPhone'), later(5));
      expect(await store.list('u1')).toEqual([{ id, deviceLabel: 'MacBook', createdAt: T0.toISOString(), lastUsedAt: null }]);
      expect(await store.credentialIdsOf('u1')).toEqual([{ id: 'cred-1', transports: ['internal'] }]);
    });

    it('finds a key by credential with owner name, key bytes and counter', async () => {
      const { store } = await setup();
      const id = await store.add('u1', key('cred-9'), T0);
      const found = await store.findByCredentialId('cred-9');
      expect(found).toMatchObject({ id, userId: 'u1', username: 'one', credentialId: 'cred-9', signCount: 4, transports: ['internal'] });
      expect([...(found?.publicKey ?? [])]).toEqual([1, 2, 3, 250]);
      expect(await store.findByCredentialId('nope')).toBeNull();
    });

    it('the counter moves only from the value that was read: two checks of one key do not both pass', async () => {
      const { store } = await setup();
      const id = (await store.add('u1', key('cred-3'), T0)) as string;
      const results = await Promise.all([store.recordUse(id, 4, 5, later(1)), store.recordUse(id, 4, 5, later(1))]);
      expect(results.filter(Boolean)).toHaveLength(1);
      expect((await store.findByCredentialId('cred-3'))?.signCount).toBe(5);
      expect(await store.recordUse(id, 4, 6, later(2))).toBe(false);
    });

    it('keeps a counter above 2^31 exact', async () => {
      const { store } = await setup();
      const id = (await store.add('u1', { ...key('cred-big'), signCount: 3_000_000_000 }, T0)) as string;
      expect((await store.findByCredentialId('cred-big'))?.signCount).toBe(3_000_000_000);
      expect(await store.recordUse(id, 3_000_000_000, 4_294_967_295, later(1))).toBe(true);
      expect((await store.findByCredentialId('cred-big'))?.signCount).toBe(4_294_967_295);
    });

    it('removes a key only for its owner', async () => {
      const { store } = await setup();
      const id = (await store.add('u1', key('cred-4'), T0)) as string;
      expect(await store.remove('u2', id)).toBe(false);
      expect(await store.remove('u1', id)).toBe(true);
      expect(await store.remove('u1', id)).toBe(false);
      expect(await store.list('u1')).toEqual([]);
    });
  });
}
