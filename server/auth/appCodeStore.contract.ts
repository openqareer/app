/* eslint-disable max-lines-per-function -- контрактный набор: один describe со списком случаев */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { challengeOf, type AppCodeStore } from './appCodeStore';

const VERIFIER = 'v'.repeat(43);
const CHALLENGE = challengeOf(VERIFIER);
const at = (seconds: number) => new Date(Date.UTC(2026, 10, 23, 1, 0, seconds));

export interface AppCodeHarness {
  readonly store: AppCodeStore;
  /** Пользователи u1 и u2 уже есть. */
  countRows(): Promise<number>;
  rawRows(): Promise<string>;
}

/** B755/B859: один набор проверок кодов входа в приложение на обеих базах. */
export function describeAppCodeContract(name: string, setup: () => Promise<AppCodeHarness>): void {
  describe(`B755: код входа в приложение (${name})`, () => {
    it('challenge — base64url(SHA-256(verifier)), как в PKCE S256', () => {
      expect(CHALLENGE).toBe(createHash('sha256').update(VERIFIER).digest('base64url'));
      expect(CHALLENGE).toMatch(/^[A-Za-z0-9_-]{43}$/u);
    });

    it('код с верным verifier отдаёт пользователя один раз', async () => {
      const { store } = await setup();
      const code = await store.issue('u1', CHALLENGE, at(0));
      expect(await store.redeem(code, VERIFIER, at(10))).toBe('u1');
      expect(await store.redeem(code, VERIFIER, at(11))).toBeNull();
    });

    it('два одновременных обмена одного кода: пользователя получит ровно один', async () => {
      const { store } = await setup();
      const code = await store.issue('u1', CHALLENGE, at(0));
      const results = await Promise.all(Array.from({ length: 6 }, () => store.redeem(code, VERIFIER, at(5))));
      expect(results.filter((id) => id === 'u1')).toHaveLength(1);
      expect(results.filter((id) => id === null)).toHaveLength(5);
    });

    it('чужой verifier не подходит, и код после этого сгорает', async () => {
      const { store } = await setup();
      const code = await store.issue('u1', CHALLENGE, at(0));
      expect(await store.redeem(code, 'x'.repeat(43), at(1))).toBeNull();
      expect(await store.redeem(code, VERIFIER, at(2))).toBeNull();
    });

    it('через 60 секунд код недействителен', async () => {
      const { store } = await setup();
      const code = await store.issue('u1', CHALLENGE, at(0));
      expect(await store.redeem(code, VERIFIER, at(60))).toBeNull();
    });

    it('неверный вид кода или verifier — отказ, код остаётся живым', async () => {
      const { store } = await setup();
      const code = await store.issue('u1', CHALLENGE, at(0));
      expect(await store.redeem('oqa_short', VERIFIER, at(1))).toBeNull();
      expect(await store.redeem(code, 'short', at(1))).toBeNull();
      expect(await store.redeem(code, VERIFIER, at(2))).toBe('u1');
    });

    it('в базе только отпечатки кода и challenge', async () => {
      const { store, rawRows } = await setup();
      const code = await store.issue('u1', CHALLENGE, at(0));
      const stored = await rawRows();
      expect(stored).not.toContain(code);
      expect(stored).not.toContain(CHALLENGE);
    });

    it('просроченные строки удаляются при выдаче нового кода', async () => {
      const { store, countRows } = await setup();
      await store.issue('u1', CHALLENGE, at(0));
      await store.issue('u2', CHALLENGE, at(61));
      expect(await countRows()).toBe(1);
    });
  });
}
