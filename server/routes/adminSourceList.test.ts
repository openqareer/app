import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../app';
import { AuthService } from '../auth/authService';
import type { ServerConfig } from '../config';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { MultiSourceVacancyEngine } from '../vacancies/multiSourceVacancyEngine';

const ADMIN = { username: 'admin.test', password: 'admin-password-for-tests' };
const ORIGIN = 'http://localhost:3000';
const cleanups: Array<() => Promise<void>> = [];

afterEach(async () => {
  for (const cleanup of cleanups.splice(0)) await cleanup();
});

async function createAdminApp() {
  const directory = mkdtempSync(join(tmpdir(), 'openqareer-admin-sources-'));
  const databasePath = join(directory, 'app.db');
  const key = Buffer.alloc(32, 8);
  const candidates = new SqliteCandidateStore({ databasePath, encryptionKey: key });
  const auth = new AuthService({ databasePath });
  await auth.seedAccounts([{ ...ADMIN, role: 'admin' as const }], candidates);
  const engine = new MultiSourceVacancyEngine();
  const config: ServerConfig = {
    host: '127.0.0.1',
    port: 3210,
    openAIKey: 'not-used-by-test',
    openRouterKey: 'not-used-by-test',
    previewToken: 'preview-token-that-is-at-least-thirty-two-characters',
    dataEncryptionKey: key,
    databasePath,
    model: 'gpt-5.6-sol',
    staticRoot: directory,
    release: 'test',
    logLevel: 'fatal',
    secureCookies: false,
    allowedOrigins: [ORIGIN],
    seedAccounts: [],
  };
  const app = await buildApp({
    config,
    coachProvider: { createTurn: () => Promise.reject(new Error('not used')) },
    candidateStore: candidates,
    authService: auth,
    multiSourceVacancyEngine: engine,
    serveStatic: false,
  });
  cleanups.push(async () => {
    await app.close();
    auth.close();
    candidates.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const login = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    headers: { origin: ORIGIN },
    payload: ADMIN,
  });
  const cookie = String(login.headers['set-cookie']).split(';')[0]!;
  const list = (query: string) =>
    app.inject({
      method: 'GET',
      url: `/api/v1/admin/vacancy-sources?${query}`,
      headers: { cookie },
    });
  return { engine, list };
}

describe('GET /api/v1/admin/vacancy-sources (B970)', () => {
  it('следующая страница не перебирает реестр заново', async () => {
    const { engine, list } = await createAdminApp();
    const walk = vi.spyOn(engine, 'getSources');
    const first = await list('offset=0');
    const second = await list(`offset=${first.json().data.nextOffset}`);

    expect(second.statusCode).toBe(200);
    expect(walk).toHaveBeenCalledTimes(1);
  });

  it.each(['offset=abc', 'offset=-1', 'status=broken'])('%s — это 422', async (query) => {
    const { list } = await createAdminApp();
    expect((await list(query)).statusCode).toBe(422);
  });
});
