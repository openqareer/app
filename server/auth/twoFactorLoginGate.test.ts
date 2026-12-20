import { describe, expect, it, vi } from 'vitest';
import { LEGAL_PACK_VERSION_ID } from '../../shared/legalRegistry';
import { startSession } from '../routes/sessionDevice';
import { createApp } from './authRoutesTestSupport';
import { totpAt } from './totp';
import { evaluateRegionAfterSignIn } from './userRegion/userRegionRuntime';

vi.mock('../routes/sessionDevice', async (original) => {
  const real = await original<typeof import('../routes/sessionDevice')>();
  return { ...real, startSession: vi.fn(real.startSession) };
});
vi.mock('./userRegion/userRegionRuntime', async (original) => {
  const real = await original<typeof import('./userRegion/userRegionRuntime')>();
  return { ...real, evaluateRegionAfterSignIn: vi.fn(real.evaluateRegionAfterSignIn) };
});

const EMAIL = 'gate@example.com';
const PASSWORD = 'candidate-password-for-gate';
const ORIGIN = 'http://localhost:3000';

async function protectedAccount() {
  const tokens: string[] = [];
  const log: string[] = [];
  const app = await createApp(async ({ token }) => void tokens.push(token), undefined, undefined, {}, {
    cabinetB640Usernames: ['gate'],
    logDestination: { write: (line) => void log.push(line) },
  });
  const post = (url: string, payload: object, cookie?: string) =>
    app.inject({ method: 'POST', url, payload, headers: { origin: ORIGIN, ...(cookie ? { cookie } : {}) } });
  const created = await post('/api/v1/auth/register', {
    email: EMAIL,
    displayName: 'Анна Смирнова',
    password: PASSWORD,
    legalConsent: { versionId: LEGAL_PACK_VERSION_ID },
  });
  const cookie = String(created.headers['set-cookie']).split(';')[0]!;
  const setup = await post('/api/v1/account/two-factor/setup', {}, cookie);
  const secret = setup.json().data.secret as string;
  const code = totpAt(secret, Math.floor(Date.now() / 1000));
  expect((await post('/api/v1/account/two-factor/enable', { code, password: PASSWORD }, cookie)).statusCode).toBe(200);
  vi.mocked(startSession).mockClear();
  vi.mocked(evaluateRegionAfterSignIn).mockClear();
  log.length = 0;
  return { post, tokens, log, secret };
}

type Account = Awaited<ReturnType<typeof protectedAccount>>;

/** Ответ шлюза ушёл — дальше по обработчику входа идти нельзя. */
async function expectStoppedAtSecondStep(account: Account, response: Awaited<ReturnType<Account['post']>>) {
  await new Promise((resolve) => setImmediate(resolve));
  expect(response.json().data).toEqual({ twoFactorRequired: true, challenge: expect.stringMatching(/^oq2_/u) });
  expect(response.headers['set-cookie']).toBeUndefined();
  expect(startSession).not.toHaveBeenCalled();
  expect(evaluateRegionAfterSignIn).not.toHaveBeenCalled();
  expect(account.log.join('')).not.toMatch(/already sent/iu);
}

describe('B859: ворота 2FA останавливают обработчик', () => {
  it('вход по паролю: до кода нет ни сессии, ни устройства, ни оценки региона', async () => {
    const account = await protectedAccount();
    const response = await account.post('/api/v1/auth/login', { username: EMAIL, password: PASSWORD });
    await expectStoppedAtSecondStep(account, response);
  });

  it('контроль: после верного кода сессия и оценка региона выполняются', async () => {
    const account = await protectedAccount();
    const step = (await account.post('/api/v1/auth/login', { username: EMAIL, password: PASSWORD })).json().data;
    const done = await account.post('/api/v1/auth/login/two-factor', {
      challenge: step.challenge,
      code: totpAt(account.secret, Math.floor(Date.now() / 1000) + 30),
    });
    expect(done.statusCode).toBe(200);
    expect(startSession).toHaveBeenCalledTimes(1);
    expect(evaluateRegionAfterSignIn).toHaveBeenCalledTimes(1);
  });

  it('сброс пароля: то же самое', async () => {
    const account = await protectedAccount();
    await account.post('/api/v1/auth/password-reset-requests', { identifier: EMAIL });
    const response = await account.post('/api/v1/auth/password-resets', {
      token: account.tokens[0],
      newPassword: 'candidate-password-after-reset',
    });
    await expectStoppedAtSecondStep(account, response);
  });
});
