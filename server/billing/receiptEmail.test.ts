import { describe, expect, it, vi } from 'vitest';
import type { SessionAuth } from '../auth/authService';
import { receiptEmail } from './receiptEmail';

const auth = (getCandidateEmail: () => Promise<string | null>) =>
  ({ getUser: async () => ({ candidateId: 'c1' }), getCandidateEmail }) as unknown as SessionAuth;

describe('B883: почта для чека за автосписание', () => {
  const log = { error: vi.fn() };

  it('подтверждённая почта передаётся', async () => {
    const options = { verificationRequired: true, log };
    expect(await receiptEmail(auth(async () => 'a@example.test'), 'u1', options)).toBe('a@example.test');
    expect(await receiptEmail(auth(async () => null), 'u1', options)).toBeNull();
  });

  it('подтверждение выключено — почту не считаем подтверждённой', async () => {
    const options = { verificationRequired: false, log };
    expect(await receiptEmail(auth(async () => 'a@example.test'), 'u1', options)).toBeNull();
  });

  it('сбой чтения не останавливает списания', async () => {
    const failing = auth(async () => {
      throw new Error('down');
    });
    expect(await receiptEmail(failing, 'u1', { verificationRequired: true, log })).toBeNull();
    expect(log.error).toHaveBeenCalledTimes(1);
  });
});
