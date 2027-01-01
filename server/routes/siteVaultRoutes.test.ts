import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SiteVaultKeyStore } from '../auth/siteVaultKeys';
import { connectorAccountKey } from '../../src/features/connections/connectorSession';
import { createApp, login, resources } from '../auth/authRoutesTestSupport';
import { SqliteCandidateActionRepository } from '../candidate/sqliteCandidateActionRepository';
import { hasAccountMandate } from '../candidateMail/accountMandate';
import { SqliteMailStore } from '../candidateMail/sqliteMailStore';

vi.mock('../candidateMail/accountMandate', () => ({ hasAccountMandate: vi.fn(() => true) }));

const PASSWORD = 'candidate-password-for-tests';
const SITE = 'http://localhost:3000';
const VAULT = '6f1c7c2e-3b8a-4c1e-9d55-2a7b0e4f9a11';
const MAC = '11111111-1111-4111-8111-111111111111';
const BROWSER = '22222222-2222-4222-8222-222222222222';
const ADDRESS = 'maria.sokolova@openqareer.com';
let account = '';
type App = Awaited<ReturnType<typeof createApp>>;

const open = (hasCandidateMail = true, logDestination?: { write(line: string): void }) =>
  createApp(undefined, undefined, undefined, {}, { cabinetB640Usernames: ['*'], hasCandidateMail, logDestination, logLevel: 'info' });

/** Вход приложения или браузера; токен один и тот же вид, разница в том, как его присылают. */
async function signIn(app: App, device: string, username = 'candidate.test', password = PASSWORD): Promise<string> {
  const response = await app.inject({
    method: 'POST', url: '/api/v1/auth/login', headers: { origin: SITE, 'x-openqareer-device-id': device }, payload: { username, password },
  });
  expect(response.statusCode).toBe(200);
  return String(response.headers['set-cookie']).split(';')[0].split('=').slice(1).join('=');
}

const ask = (app: App, what: 'create' | 'open', token: string, headers: Record<string, string> = {}, payload: object = {}) =>
  app.inject({
    method: 'POST', url: `/api/v1/desktop/site-vault/${what}`, headers: { authorization: `Bearer ${token}`, ...headers },
    payload: { account, vaultId: VAULT, ...payload },
  });

/** Адрес для писем кандидат получает раньше ключа: с ним создаётся аккаунт. */
const openBox = () => vi.spyOn(SqliteMailStore.prototype, 'mailbox').mockImplementation(async (candidateId) => ({
  candidateId, address: ADDRESS, personalEmail: 'maria@example.com', language: 'ru', locked: false,
}));
const act = (app: App, method: 'POST' | 'DELETE' | 'GET', url: string, token: string) =>
  app.inject({ method, url, headers: { origin: SITE, authorization: `Bearer ${token}` } });

function stored(): number {
  const database = new DatabaseSync(join(resources.at(-1)!.directory, 'app.db'));
  const { n } = database.prepare('SELECT COUNT(*) AS n FROM site_vault_keys').get() as { n: number };
  database.close();
  return n;
}

describe('ключ паролей площадок (B1013)', () => {
  beforeEach(async () => {
    account = await connectorAccountKey('candidate.test');
    vi.mocked(hasAccountMandate).mockReturnValue(true);
    openBox();
  });
  afterEach(() => void vi.restoreAllMocks());

  it('приложение заводит ключ и получает его же; без ключа ответ «нет ключа», а не новый', async () => {
    const app = await open();
    const token = await signIn(app, MAC);
    const absent = await ask(app, 'open', token);
    expect([absent.statusCode, absent.json().error.code]).toEqual([404, 'vault_key_missing']);
    const created = await ask(app, 'create', token);
    expect(created.statusCode).toBe(200);
    expect(created.headers['cache-control']).toBe('no-store');
    expect(created.json().data.email).toBe(ADDRESS);
    expect((await ask(app, 'open', token)).json().data).toEqual({ key: created.json().data.key });
    expect((await ask(app, 'open', token, {}, { vaultId: 'x' })).statusCode).toBe(422);
  });

  it('страница, cookie и просроченный вход ключа не получают', async () => {
    const app = await open();
    const token = await signIn(app, MAC);
    await ask(app, 'create', token);
    const fromPage: Record<string, string>[] = [{ origin: 'https://openqareer.com' }, { 'sec-fetch-site': 'same-origin' }, { 'sec-fetch-mode': 'cors' }];
    for (const headers of fromPage) {
      expect((await ask(app, 'open', token, headers)).json().error.code).toBe('app_only');
    }
    const byCookie = await app.inject({
      method: 'POST', url: '/api/v1/desktop/site-vault/open', headers: { cookie: `openqareer_session=${token}` }, payload: { account, vaultId: VAULT },
    });
    expect(byCookie.statusCode).toBe(403);
    const stranger = await ask(app, 'open', 'no-such-session');
    expect([stranger.statusCode, stranger.json().error.code]).not.toEqual([404, 'vault_key_missing']);
    expect(stranger.statusCode).toBeGreaterThanOrEqual(400);
  });

  it('вход администратора «от имени» ключа не получает', async () => {
    const app = await open();
    const { cookie } = await login(app, 'admin.test', 'admin-password-for-tests');
    await ask(app, 'create', await signIn(app, MAC));
    const users = (await app.inject({ method: 'GET', url: '/api/v1/admin/users', headers: { cookie } })).json().data;
    const list = (Array.isArray(users) ? users : users.users) as { id: string; username: string }[];
    const { id } = list.find(({ username }) => username === 'candidate.test')!;
    const entered = await app.inject({ method: 'POST', url: `/api/v1/admin/users/${id}/impersonate`, headers: { origin: SITE, cookie }, payload: {} });
    const token = String(entered.headers['set-cookie']).split(';')[0].split('=').slice(1).join('=');
    expect((await ask(app, 'open', token)).json().error.code).toBe('impersonation_forbidden');
    await act(app, 'POST', '/api/v1/auth/logout', token);
    expect(stored()).toBe(1);
  });

  it('повторный вход на том же устройстве ключ сохраняет, выход в браузере тоже, выход в приложении стирает', async () => {
    const app = await open();
    const { key } = (await ask(app, 'create', await signIn(app, MAC))).json().data;
    const again = await signIn(app, MAC);
    await act(app, 'POST', '/api/v1/auth/logout', await signIn(app, BROWSER));
    expect((await ask(app, 'open', again)).json().data).toEqual({ key });
    expect((await act(app, 'POST', '/api/v1/auth/logout', again)).statusCode).toBe(204);
    expect(stored()).toBe(0);
  });

  it('«выйти на других», отзыв устройства и удаление кабинета стирают ключ', async () => {
    const app = await open();
    const browser = await signIn(app, BROWSER);
    await ask(app, 'create', await signIn(app, MAC));
    const sessions = (await act(app, 'GET', '/api/v1/account', browser)).json().data.sessions as { id: string; current?: boolean; isCurrent?: boolean }[];
    for (const { id } of sessions) await act(app, 'DELETE', `/api/v1/account/sessions/${id}`, browser);
    expect(stored()).toBe(0);
    await ask(app, 'create', await signIn(app, MAC));
    await act(app, 'DELETE', '/api/v1/account/sessions', browser);
    expect(stored()).toBe(0);
    const mac = await signIn(app, MAC);
    await ask(app, 'create', mac);
    expect((await act(app, 'POST', '/api/v1/candidate/account/deletion', mac)).statusCode).toBe(200);
    expect(stored()).toBe(0);
  });

  it('без согласия ключ не заводится, но заведённый открывается', async () => {
    const app = await open();
    const token = await signIn(app, MAC);
    await ask(app, 'create', token);
    vi.mocked(hasAccountMandate).mockReturnValue(false);
    expect((await ask(app, 'create', token)).json().error.code).toBe('mandate_required');
    expect((await ask(app, 'open', token)).statusCode).toBe(200);
  });

  it('перед каждым новым аккаунтом: согласие, пауза и адрес для писем; вход в созданный их не ждёт', async () => {
    const app = await open();
    const token = await signIn(app, MAC);
    await ask(app, 'create', token);
    const register = async () => {
      const { statusCode, ...answer } = await ask(app, 'open', token, {}, { purpose: 'register' });
      return statusCode === 200 ? answer.json().data.email : answer.json().error.code;
    };
    expect(await register()).toBe(ADDRESS);
    vi.mocked(hasAccountMandate).mockReturnValue(false);
    expect(await register()).toBe('mandate_required');
    vi.mocked(hasAccountMandate).mockReturnValue(true);
    const pause = vi.spyOn(SqliteCandidateActionRepository.prototype, 'isKillSwitchActive').mockReturnValue(true);
    expect([await register(), (await ask(app, 'create', token)).json().error.code]).toEqual(['actions_paused', 'actions_paused']);
    pause.mockReturnValue(false);
    openBox().mockResolvedValue(null);
    expect(await register()).toBe('mailbox_missing');
    expect((await ask(app, 'open', token)).statusCode).toBe(200);
  });

  it('приложение ещё держит прежнего человека: ключ не заводится и не выдаётся', async () => {
    const app = await open();
    const token = await signIn(app, MAC);
    const previous = { account: await connectorAccountKey('previous.test') };
    for (const what of ['create', 'open'] as const) {
      expect((await ask(app, what, token, {}, previous)).json().error.code).toBe('vault_other_account');
    }
    expect(stored()).toBe(0);
  });

  it('сбой стирания ключа выход не останавливает', async () => {
    const app = await open();
    const token = await signIn(app, MAC);
    await ask(app, 'create', token);
    vi.spyOn(SiteVaultKeyStore.prototype, 'forgetThisDevice').mockRejectedValue(new Error('база занята'));
    expect((await act(app, 'POST', '/api/v1/auth/logout', token)).statusCode).toBe(204);
    expect((await ask(app, 'open', token)).json().error.code).toBe('route_not_found');
  });

  it('ни ключ, ни номер не видны в аккаунте и журнале; без почты для кодов маршрута нет', async () => {
    const lines: string[] = [];
    const app = await open(true, { write: (line) => void lines.push(line) });
    const token = await signIn(app, MAC);
    await ask(app, 'open', token);
    const { key } = (await ask(app, 'create', token)).json().data as { key: string };
    await ask(app, 'open', token);
    await ask(app, 'open', token, { origin: SITE });
    const noted = lines.map((line) => JSON.parse(line) as Record<string, unknown>).filter(({ msg }) => msg === 'site-vault-key');
    expect(noted.map(({ action, result }) => [action, result])).toEqual([['open', 'vault_key_missing'], ['create', 'issued'], ['open', 'issued'], ['open', 'app_only']]);
    const account = await act(app, 'GET', '/api/v1/account', token);
    const exported = await act(app, 'GET', '/api/v1/candidate/export', token);
    expect(lines.join('\n')).not.toContain(ADDRESS);
    for (const secret of [key, VAULT]) expect([account.body, exported.body, ...lines].join('\n')).not.toContain(secret);
    const off = await open(false);
    const missing = await ask(off, 'open', await signIn(off, MAC));
    expect(missing.statusCode).toBe(404);
    expect(missing.json().error?.code).not.toBe('vault_key_missing');
  });
});
