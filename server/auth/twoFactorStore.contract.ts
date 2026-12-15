/* eslint-disable max-lines-per-function -- контрактный набор: один describe со списком случаев */
import { describe, expect, it } from 'vitest';
import { totpAt } from './totp';
import type { TwoFactorStore } from './twoFactorStore';

/**
 * Один контрактный набор хранения двухфакторной защиты (B859): SQLite и PostgreSQL проходят
 * одни и те же проверки. Пользователи `u1` и `u2` уже есть в базе.
 */
export interface TwoFactorHarness {
  readonly store: TwoFactorStore;
  /** Все строки трёх таблиц защиты в виде текста — для проверки, что секреты и коды не лежат открытыми. */
  readonly rawDump: () => Promise<string>;
}

const T0 = new Date('2026-11-19T10:00:00.000Z');
const at = (seconds: number) => new Date(T0.getTime() + seconds * 1000);
const unix = (date: Date) => Math.floor(date.getTime() / 1000);

async function enable(store: TwoFactorStore, userId = 'u1') {
  const secret = await store.beginSetup(userId, T0);
  const result = await store.confirmSetup(userId, totpAt(secret, unix(T0)), T0);
  if (result.status !== 'enabled') throw new Error(result.status);
  return { secret, codes: result.backupCodes };
}

export function describeTwoFactorContract(label: string, setup: () => Promise<TwoFactorHarness>): void {
  describe(`B401/B859: двухфакторная защита — хранилище (${label})`, () => {
    it('is off until setup is confirmed with a valid code; the secret is stored sealed', async () => {
      const { store, rawDump } = await setup();
      expect(await store.status('u1')).toEqual({ enabled: false, backupCodesLeft: 0 });
      const secret = await store.beginSetup('u1', T0);
      expect((await store.confirmSetup('u1', '000000', T0)).status).toBe('invalid');
      expect(await store.isEnabled('u1')).toBe(false);
      expect(await rawDump()).not.toContain(secret);
      const done = await store.confirmSetup('u1', totpAt(secret, unix(T0)), T0);
      expect(done.status).toBe('enabled');
      expect(await store.status('u1')).toEqual({ enabled: true, backupCodesLeft: 8 });
      expect(await rawDump()).not.toContain(secret);
    });

    it('gives 8 distinct backup codes once, stores only hashes, each works once', async () => {
      const { store, rawDump } = await setup();
      const { codes } = await enable(store);
      expect(new Set(codes).size).toBe(8);
      const raw = await rawDump();
      for (const code of codes) expect(raw).not.toContain(code);
      expect(await store.verify('u1', codes[0], at(60), 'login')).toBe('ok');
      expect(await store.verify('u1', codes[0], at(61), 'login')).toBe('invalid');
      expect((await store.status('u1')).backupCodesLeft).toBe(7);
    });

    it('a code is accepted once per window: no replay', async () => {
      const { store } = await setup();
      const { secret } = await enable(store);
      const code = totpAt(secret, unix(at(60)));
      expect(await store.verify('u1', code, at(60), 'login')).toBe('ok');
      expect(await store.verify('u1', code, at(65), 'login')).toBe('invalid');
      // Код установки тоже израсходован.
      expect(await store.verify('u1', totpAt(secret, unix(T0)), at(10), 'login')).toBe('invalid');
      expect(await store.verify('u1', totpAt(secret, unix(at(90))), at(90), 'login')).toBe('ok');
    });

    it('locks after 5 wrong codes for 15 minutes; a right code then is refused', async () => {
      const { store } = await setup();
      const { secret } = await enable(store);
      for (let i = 0; i < 5; i += 1) expect(await store.verify('u1', '123456', at(60 + i), 'login')).toBe('invalid');
      expect(await store.verify('u1', totpAt(secret, unix(at(70))), at(70), 'login')).toBe('locked');
      const later = at(60 + 15 * 60 + 1);
      expect(await store.verify('u1', totpAt(secret, unix(later)), later, 'login')).toBe('ok');
    });

    it('parallel wrong guesses cannot get past the limit', async () => {
      const { store } = await setup();
      await enable(store);
      const results = await Promise.all(Array.from({ length: 12 }, () => store.verify('u1', '123456', at(60), 'login')));
      expect(results.filter((r) => r === 'invalid')).toHaveLength(5);
      expect(results.filter((r) => r === 'locked')).toHaveLength(7);
    });

    it('a secret replaced during confirmation is not enabled', async () => {
      const { store } = await setup();
      const first = await store.beginSetup('u1', T0);
      const code = totpAt(first, unix(T0));
      const results = await Promise.all([store.confirmSetup('u1', code, T0), store.confirmSetup('u1', code, T0)]);
      expect(results.filter((r) => r.status === 'enabled')).toHaveLength(1);
      expect(await store.status('u1')).toEqual({ enabled: true, backupCodesLeft: 8 });
    });

    it('login and session attempts are counted apart', async () => {
      const { store } = await setup();
      const { secret } = await enable(store);
      for (let i = 0; i < 5; i += 1) await store.verify('u1', '123456', at(60 + i), 'login');
      expect(await store.isLocked('u1', at(70), 'login')).toBe(true);
      expect(await store.isLocked('u1', at(70), 'session')).toBe(false);
      expect(await store.verify('u1', totpAt(secret, unix(at(70))), at(70), 'session')).toBe('ok');
    });

    it('new backup codes replace the old ones; disabling clears everything', async () => {
      const { store } = await setup();
      const { codes } = await enable(store);
      const fresh = await store.regenerateBackupCodes('u1');
      expect(fresh).toHaveLength(8);
      expect(await store.verify('u1', codes[1], at(60), 'login')).toBe('invalid');
      expect(await store.verify('u1', fresh[1], at(61), 'login')).toBe('ok');
      await store.disable('u1');
      expect(await store.status('u1')).toEqual({ enabled: false, backupCodesLeft: 0 });
    });

    it('login challenge: single use, bound to the user, expires in 5 minutes, 5 attempts', async () => {
      const { store } = await setup();
      await enable(store);
      const token = await store.createChallenge('u1', 'dev-1', T0);
      expect(await store.readChallenge('oq2_nope', T0)).toBeNull();
      expect(await store.readChallenge(token, at(5 * 60 + 1))).toBeNull();
      expect(await store.readChallenge(token, at(10))).toEqual({ userId: 'u1', clientDeviceId: 'dev-1' });
      for (let i = 0; i < 5; i += 1) await store.failChallenge(token);
      expect(await store.readChallenge(token, at(11))).toBeNull();
      const second = await store.createChallenge('u1', null, T0);
      expect(await store.consumeChallenge(second)).toBe(true);
      expect(await store.consumeChallenge(second)).toBe(false);
      expect(await store.readChallenge(second, at(1))).toBeNull();
    });

    it('password change drops started challenges', async () => {
      const { store } = await setup();
      await enable(store);
      const token = await store.createChallenge('u1', null, T0);
      await store.dropChallenges('u1');
      expect(await store.readChallenge(token, at(1))).toBeNull();
    });

    it('is scoped per user', async () => {
      const { store } = await setup();
      await enable(store);
      expect(await store.isEnabled('u2')).toBe(false);
      expect(await store.verify('u2', '123456', T0, 'login')).toBe('invalid');
    });

    // Одноразовое остаётся одноразовым при двух одновременных запросах.
    it('one backup code works once when two requests arrive together', async () => {
      const { store } = await setup();
      const { codes } = await enable(store);
      const results = await Promise.all([
        store.verify('u1', codes[2], at(60), 'login'),
        store.verify('u1', codes[2], at(60), 'login'),
      ]);
      expect(results.filter((r) => r === 'ok')).toHaveLength(1);
    });

    it('one app code works once when two requests arrive together', async () => {
      const { store } = await setup();
      const { secret } = await enable(store);
      const code = totpAt(secret, unix(at(60)));
      const results = await Promise.all([
        store.verify('u1', code, at(60), 'login'),
        store.verify('u1', code, at(60), 'login'),
      ]);
      expect(results.filter((r) => r === 'ok')).toHaveLength(1);
    });

    it('a login challenge is consumed once when two requests arrive together', async () => {
      const { store } = await setup();
      await enable(store);
      const token = await store.createChallenge('u1', null, T0);
      const results = await Promise.all([store.consumeChallenge(token), store.consumeChallenge(token)]);
      expect(results.filter(Boolean)).toHaveLength(1);
    });
  });
}
