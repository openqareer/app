import { once } from 'node:events';
import { request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../app';
import { config as baseConfig, noSessions, successProvider } from '../appTestHarness';
import type { SessionAuth } from '../auth/authService';
import type { AuthPrincipal } from '../auth/authTypes';
import { closePgLite, closePgTestPools, freshPgPool } from '../auth/postgres/pgTestPool';
import { hasAccountMandate } from '../candidateMail/accountMandate';
import { migrateMailSchema } from '../candidateMail/mailSchema';
import { MailSeal } from '../candidateMail/mailSeal';
import { headOf, signRequest, type SignedHeaders } from '../candidateMail/mailSignature';
import { PostgresMailStore } from '../candidateMail/postgresMailStore';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';

vi.mock('../candidateMail/accountMandate', () => ({ hasAccountMandate: vi.fn(() => true) }));

const INBOUND = '/api/v1/integrations/candidate-mail';
const MAIL = '/api/v1/candidate/mail';
const PROBE = 'probe.abcdefgh@openqareer.com';
const origin = 'http://localhost:3000';
const secret = Buffer.alloc(32, 4);
const claimBody = { host: 'jobs.nordwind.example', company: 'Nordwind', platform: 'ukg_pro' };
type App = Awaited<ReturnType<typeof buildApp>>;

let app: App;
let store: PostgresMailStore;
let candidates: SqliteCandidateStore;
let principal: AuthPrincipal;
let adminCalls: string[];
let authService: SessionAuth & Required<Pick<SessionAuth, 'getUser'>>;
const resend = vi.fn<typeof fetch>(async () => Response.json({ id: '1' }));

async function build(enabled = true, logDestination?: { write(line: string): void }): Promise<App> {
  authService = {
    ...noSessions,
    authenticate: async () => principal,
    getUser: async () => ({ candidateId: principal.candidate?.id ?? 'c1', email: 'maria@example.com' }) as never,
    deleteUserByAdmin: async () => undefined,
    adminSetUserPassword: async () => void adminCalls.push('password'),
    updateUserByAdmin: async () => { adminCalls.push('update'); return {} as never; },
  };
  return buildApp({
    ...(logDestination ? { logDestination } : {}),
    config: {
      ...baseConfig,
      ...(logDestination ? { logLevel: 'error' as const } : {}),
      cabinetB640Usernames: ['*'],
      telegramBotToken: 'test-bot',
      telegramOwnerChatId: '1',
      accountEmail: { apiKey: 'test-key-123', from: 'noreply@openqareer.com', publicBaseUrl: 'https://openqareer.com' },
      candidateMail: { enabled, storage: { kind: 'postgres', urls: [] }, inboundKeys: new Map([['k1', secret]]), forwardFrom: 'letters@mail.openqareer.com', probeAddress: PROBE },
    },
    authService,
    candidateStore: candidates,
    candidateMailStore: store,
    coachProvider: successProvider,
    serveStatic: false,
  });
}

beforeEach(async () => {
  vi.mocked(hasAccountMandate).mockReturnValue(true);
  vi.stubGlobal('fetch', resend);
  resend.mockClear();
  adminCalls = [];
  const pool = await freshPgPool();
  await migrateMailSchema(pool);
  store = new PostgresMailStore(pool, new MailSeal(baseConfig.dataEncryptionKey));
  candidates = new SqliteCandidateStore({ databasePath: ':memory:', encryptionKey: baseConfig.dataEncryptionKey });
  const candidate = candidates.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  principal = {
    userId: 'u1', username: 'maria.test', email: 'maria@example.com', displayName: 'Мария Соколова', role: 'candidate',
    isTest: true, candidate, emailVerified: true,
  };
  app = await build();
}, 60_000); // Первый запуск встроенной базы на загруженной машине дольше обычных 10 секунд.
afterEach(async () => {
  await app.close();
  candidates.close();
  vi.unstubAllGlobals();
});
afterAll(async () => {
  await closePgTestPools();
  await closePgLite();
});

const call = (method: 'GET' | 'POST' | 'DELETE', url: string, payload?: object, device = 'device-one') =>
  app.inject({ method, url, headers: { origin, cookie: 's=1', 'x-openqareer-device-id': device }, ...(payload ? { payload } : {}) });

function inbound(to: string, text: string, over: Partial<SignedHeaders> = {}, subject = 'Subject: x') {
  const body = Buffer.from(['Authentication-Results: mx.cloudflare.net; dmarc=pass header.from=ats.example', 'From: ATS <no-reply@ats.example>', subject, '', text].join('\r\n'));
  const headers: SignedHeaders = {
    'x-oq-key': 'k1', 'x-oq-timestamp': String(Date.now()), 'x-oq-received': String(Date.now()),
    'x-oq-to': encodeURIComponent(to), 'x-oq-from': '', 'x-oq-length': String(body.length), 'x-oq-head': headOf(body),
  };
  const signature = signRequest('POST', INBOUND, headers, secret);
  return app.inject({ method: 'POST', url: INBOUND, headers: { ...headers, 'x-oq-signature': signature, 'content-type': 'application/octet-stream', ...over }, payload: body });
}

describe('письма кандидата (B1013)', () => {
  it('путь целиком: заявка, код, подтверждение отправителя, аккаунт', async () => {
    const started = await call('POST', `${MAIL}/claims`, claimBody);
    expect(started.statusCode).toBe(201);
    const { id, address } = started.json().data;
    expect(address).toMatch(/sokolova\.[a-z0-9]{8}@openqareer\.com$/u);
    expect((await inbound(address, 'Your verification code is 482913')).json()).toEqual({ data: { result: 'stored' } });

    const review = (await call('GET', `${MAIL}/claims/${id}`)).json().data;
    expect(review).toMatchObject({ state: 'review', senderDomain: 'ats.example', secret: null });
    expect((await call('GET', `${MAIL}/claims/${id}`, undefined, 'device-two')).statusCode).toBe(404);
    const accepted = await call('POST', `${MAIL}/claims/${id}/accept`);
    expect(accepted.json().data.secret).toEqual({ kind: 'code', value: '482913' });
    expect((await call('POST', `${MAIL}/claims/${id}/finish`, { created: true })).statusCode).toBe(204);

    const cabinet = await call('GET', MAIL);
    expect(cabinet.json().data).toMatchObject({ address, locked: false, accounts: [{ host: claimBody.host }], letters: [{ kind: 'access' }] });
    expect(cabinet.body).not.toContain('482913');
  });

  it('без согласия адрес не выдаётся и письма не принимаются', async () => {
    const { address } = (await call('POST', `${MAIL}/claims`, claimBody)).json().data;
    vi.mocked(hasAccountMandate).mockReturnValue(false);
    expect((await call('POST', `${MAIL}/claims`, claimBody)).statusCode).toBe(403);
    expect((await inbound(address, 'x')).json().data.result).toBe('closed');
  });

  it('нет места: письмо для пересылки повторит приёмник, остальные приняты; владелец узнаёт один раз', async () => {
    const save = vi.spyOn(store, 'saveLetter').mockResolvedValue('full');
    const { address } = (await call('POST', `${MAIL}/claims`, claimBody)).json().data;
    expect((await inbound(address, 'Привет')).statusCode).toBe(503);
    save.mockResolvedValue('stored_text');
    const taken = await inbound(address, 'Привет');
    expect([taken.statusCode, taken.json().data]).toEqual([200, { result: 'stored' }]);
    const told = resend.mock.calls.filter(([url]) => String(url).includes('api.telegram.org'));
    expect(told).toHaveLength(1);
    expect(JSON.stringify(told[0][1]?.body)).not.toMatch(/Привет|@/u);
  });

  it('проверочное письмо отмечается принятым и нигде не хранится', async () => {
    const received = vi.spyOn(store, 'settleProbe');
    const subject = 'Subject: Проверка приёма писем 6f1c7c2e-3b8a-4c1e-9d55-2a7b0e4f9a11';
    expect((await inbound(PROBE, 'x', {}, subject)).json().data.result).toBe('stored');
    expect(received).toHaveBeenCalledWith('6f1c7c2e-3b8a-4c1e-9d55-2a7b0e4f9a11');
  });

  it('файл выгрузки: адрес, аккаунты, регистрации и письма, без кода, ключей и чужого', async () => {
    const first = (await call('POST', `${MAIL}/claims`, claimBody)).json().data;
    await inbound(first.address, 'Your verification code is 482913');
    await call('POST', `${MAIL}/claims/${first.id}/accept`);
    const pending = await call('GET', '/api/v1/candidate/export');
    expect(pending.body).not.toContain('482913');
    await call('POST', `${MAIL}/claims/${first.id}/finish`, { created: true });
    await inbound(first.address, 'Приглашаем на интервью');
    const other = await store.openMailbox({ candidateId: 'other', personalEmail: 'other@example.com', language: 'ru', displayName: 'Чужой' }, new Date());
    await inbound(other.address, 'Чужое письмо');

    const exported = await call('GET', '/api/v1/candidate/export');
    const { mail } = exported.json().data;
    expect(Object.keys(mail).sort()).toEqual(['accounts', 'address', 'forwardedTo', 'language', 'letters', 'registrations']);
    expect(mail).toMatchObject({
      address: first.address,
      forwardedTo: 'maria@example.com',
      accounts: [{ host: claimBody.host, company: claimBody.company }],
      registrations: [{ host: claimBody.host, state: 'closed', senderDomain: 'ats.example' }],
    });
    expect(mail.letters.map((letter: { text: string }) => letter.text.trim()).sort()).toEqual(['Your verification code is •••', 'Приглашаем на интервью']);
    expect(exported.body).not.toMatch(/482913|Чужое|other@example|deviceHash|_sealed/u);
  });

  it('вход администратора «от имени» не видит писем ни в кабинете, ни в выгрузке', async () => {
    await call('POST', `${MAIL}/claims`, claimBody);
    expect((await call('GET', '/api/v1/candidate/export')).json().data.mail.address).toContain('@openqareer.com');
    principal = { ...principal, impersonatedBy: 'admin' };
    expect((await call('GET', MAIL)).statusCode).toBe(403);
    expect((await call('POST', `${MAIL}/claims`, claimBody)).statusCode).toBe(403);
    const exported = await call('GET', '/api/v1/candidate/export');
    expect(exported.statusCode).toBe(200);
    expect(exported.json().data.mail).toBeUndefined();
  });

  it('новый пароль или почта от администратора закрывают письма до кода с прежней почты', async () => {
    const { address } = (await call('POST', `${MAIL}/claims`, claimBody)).json().data;
    await inbound(address, 'Привет');
    const person = principal;
    const asAdmin = async (method: 'POST' | 'PATCH', url: string, payload: object) => {
      principal = { ...person, role: 'admin', candidate: null };
      const lookup = person.candidate!.id;
      vi.spyOn(store, 'lock').mockImplementationOnce((_id, now) => PostgresMailStore.prototype.lock.call(store, lookup, now));
      const response = await app.inject({ method, url, headers: { origin, cookie: 's=1' }, payload });
      principal = person;
      return response;
    };
    expect((await asAdmin('PATCH', '/api/v1/admin/users/u1', { email: 'maria@example.com', displayName: 'М' })).statusCode).toBe(200);
    expect((await call('GET', MAIL)).json().data.locked).toBe(false);
    vi.restoreAllMocks();
    vi.stubGlobal('fetch', resend);
    expect((await asAdmin('PATCH', '/api/v1/admin/users/u1', { email: 'other@example.com' })).statusCode).toBe(200);
    principal = { ...person, email: 'other@example.com' };
    expect((await call('GET', MAIL)).json().data).toMatchObject({ locked: true, letters: [] });
    const exported = await call('GET', '/api/v1/candidate/export');
    expect(exported.json().data.mail).toMatchObject({ letters: [], registrations: [], forwardedTo: null });
    expect(exported.body).not.toContain('maria@example.com');
    expect((await call('POST', `${MAIL}/claims`, claimBody)).statusCode).toBe(423);

    expect((await call('POST', `${MAIL}/unlock`)).statusCode).toBe(202);
    const mail = JSON.parse(String(resend.mock.calls.at(-1)?.[1]?.body));
    expect(mail.to).toEqual(['maria@example.com']);
    expect((await call('POST', `${MAIL}/unlock`)).statusCode).toBe(429);
    const code = /\d{8}/u.exec(mail.text)![0];
    expect((await call('POST', `${MAIL}/unlock/confirm`, { code: code === '00000000' ? '00000001' : '00000000' })).statusCode).toBe(400);
    expect((await call('POST', `${MAIL}/unlock/confirm`, { code })).statusCode).toBe(204);
    expect((await call('GET', MAIL)).json().data).toMatchObject({ locked: false, letters: [{ text: expect.stringContaining('Привет') }] });
  });

  it('пароль не меняется, если письма закрыть не вышло', async () => {
    principal = { ...principal, role: 'admin' };
    vi.spyOn(store, 'lock').mockRejectedValue(new Error('база писем недоступна'));
    const response = await app.inject({ method: 'POST', url: '/api/v1/admin/users/u1/reset-password', headers: { origin, cookie: 's=1' }, payload: { newPassword: 'a-long-enough-password' } });
    expect(response.statusCode).toBeGreaterThanOrEqual(400);
    expect(adminCalls).toEqual([]);
  });

  it('отказы в подписи пишутся в журнал не чаще раза в минуту, с числом пропущенных', async () => {
    const lines: string[] = [];
    await app.close();
    app = await build(true, { write: (line) => void lines.push(line) });
    const clock = vi.spyOn(Date, 'now');
    const start = Date.now();
    for (const afterMs of [0, 1_000, 59_000, 61_000]) {
      clock.mockReturnValue(start + afterMs);
      expect((await inbound('a', 'x', { 'x-oq-key': 'k2' })).statusCode).toBe(401);
    }
    clock.mockRestore();
    const refused = lines.map((line) => JSON.parse(line) as { msg: string; skipped?: number }).filter(({ msg }) => msg === 'candidate-mail-refused');
    expect(refused.map(({ skipped }) => skipped)).toEqual([0, 2]);
  });

  it('чужая подпись, подменённый адрес и лишняя длина — отказ', async () => {
    expect((await inbound('a', 'x', { 'x-oq-key': 'k2' })).statusCode).toBe(401);
    expect((await inbound('a', 'x', { 'x-oq-to': 'b' })).statusCode).toBe(401);
    expect((await inbound('a', 'x', { 'x-oq-length': '1' })).statusCode).toBe(401);
    expect((await app.inject({ method: 'POST', url: INBOUND, payload: { a: 1 } })).statusCode).toBe(401);
    expect((await inbound('support@openqareer.com', 'x')).json().data.result).toBe('unknown');
  });

  it('сумма принимаемых тел ограничена; обрыв связи её освобождает', async () => {
    await app.listen({ port: 0, host: '127.0.0.1' });
    const { port } = app.server.address() as AddressInfo;
    const SIZE = String(8 * 1_024 * 1_024);
    const start = () => new Promise<() => void>((resolve) => {
      const headers: SignedHeaders = {
        'x-oq-key': 'k1', 'x-oq-timestamp': String(Date.now()), 'x-oq-received': '1', 'x-oq-to': 'a', 'x-oq-from': '', 'x-oq-length': SIZE, 'x-oq-head': '0'.repeat(64),
      };
      const client = request({ port, host: '127.0.0.1', path: INBOUND, method: 'POST', headers: {
        ...headers, 'x-oq-signature': signRequest('POST', INBOUND, headers, secret), 'content-length': SIZE, 'content-type': 'application/octet-stream',
      } });
      client.on('error', () => undefined);
      client.write('начало', () => resolve(() => client.destroy()));
    });
    const big = 'x'.repeat(8 * 1_024 * 1_024);
    const seen = once(app.server, 'request');
    const breakOff = await start();
    // Иначе большое письмо заняло бы место раньше, и отказ получило бы первое.
    await seen;
    // Первое тело ещё принимается: второе такое же получает отказ, а маленькое проходит.
    await vi.waitFor(async () => expect((await inbound('support@openqareer.com', big)).statusCode).toBe(503));
    expect((await inbound('support@openqareer.com', 'x')).statusCode).toBe(200);
    breakOff();
    await vi.waitFor(async () => expect((await inbound('support@openqareer.com', big)).statusCode).toBe(200), { timeout: 20_000 });
    expect((await inbound('support@openqareer.com', big)).statusCode).toBe(200);
  }, 60_000);

  it('рядом с приёмником остальные маршруты по-прежнему читают JSON', async () => {
    expect((await call('POST', `${MAIL}/claims`, { ...claimBody, host: 'не узел' })).statusCode).toBe(422);
  });

  it('удаление аккаунта стирает письма', async () => {
    const { address } = (await call('POST', `${MAIL}/claims`, claimBody)).json().data;
    await inbound(address, 'Привет');
    expect((await call('DELETE', '/api/v1/candidate/me')).statusCode).toBe(204);
    expect(await store.mailbox(principal.candidate!.id)).toBeNull();
    expect(await store.letters(principal.candidate!.id)).toEqual([]);
  });

  it('удаление пользователя администратором стирает письма', async () => {
    const candidateId = principal.candidate!.id;
    await call('POST', `${MAIL}/claims`, claimBody);
    expect(await store.mailbox(candidateId)).not.toBeNull();
    // Кабинет администратора другой, удаляемого пользователя отдаёт getUser.
    vi.spyOn(authService, 'getUser').mockResolvedValue({ candidateId } as never);
    principal = { ...principal, userId: 'admin-1', role: 'admin', candidate: null };
    const response = await app.inject({ method: 'DELETE', url: '/api/v1/admin/users/u1', headers: { origin, cookie: 's=1' } });
    expect(response.statusCode).toBe(200);
    expect(await store.mailbox(candidateId)).toBeNull();
  });

  it('выключено: маршрутов нет', async () => {
    await app.close();
    app = await build(false);
    expect((await call('GET', MAIL)).statusCode).toBe(404);
    expect((await inbound('a', 'x')).statusCode).toBe(404);
  });
});
