import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { LEGAL_PACK_VERSION_ID } from '../../shared/legalRegistry';
import { createApp, resources } from './authRoutesTestSupport';

const ORIGIN = { origin: 'http://localhost:3000' };
const EMAIL = 'privacy.person@example.com';

describe('после входа, сброса, регистрации и подтверждения почты счётчики без персональных данных (B859)', () => {
  it('в limit_events и limit_windows нет ни IP, ни почты, ни логина, ни id кандидата', async () => {
    const app = await createApp(async () => undefined, undefined, undefined, {
      emailVerificationRequired: true,
      emailVerificationHashKey: Buffer.alloc(32, 8),
      emailVerificationFixedCode: '123456',
    });
    const post = (url: string, payload: unknown, headers: Record<string, string> = {}) =>
      app.inject({ method: 'POST', url, headers: { ...ORIGIN, ...headers }, payload: payload as object });
    await post('/api/v1/auth/login', { username: 'candidate.test', password: 'candidate-password-for-tests' });
    await post('/api/v1/auth/password-reset-requests', { identifier: EMAIL });
    const registered = await post('/api/v1/auth/register', {
      email: EMAIL,
      displayName: 'Приватный Человек',
      password: 'candidate-password-for-tests',
      legalConsent: { versionId: LEGAL_PACK_VERSION_ID },
    });
    const cookie = String(registered.headers['set-cookie']).split(';')[0]!;
    await post('/api/v1/auth/email-verification/resend', {}, { cookie });
    await post('/api/v1/auth/email-verification/verify', { code: '000000' }, { cookie });

    const resource = resources.at(-1)!;
    const database = new DatabaseSync(join(resource.directory, 'app.db'));
    const rows = JSON.stringify([
      database.prepare('SELECT * FROM limit_events').all(),
      database.prepare('SELECT * FROM limit_windows').all(),
    ]);
    const candidateId = (registered.json().data?.candidate?.id ?? registered.json().data?.candidateId ?? 'no-candidate-id') as string;
    expect(rows.length).toBeGreaterThan(100);
    for (const forbidden of ['127.0.0.1', EMAIL, 'privacy.person', 'candidate.test', candidateId]) {
      expect(rows).not.toContain(forbidden);
    }
    database.close();
  });
});
