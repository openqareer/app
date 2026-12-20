import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from './app';
import type { ServerConfig } from './config';
import { AuthService } from './auth/authService';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import { successProvider } from './appTestHarness';
import { activateBasic, withDatabase } from './testHelpers/consultationSeeds';

/** Хранилище денег с настоящей задержкой: так аккаунт лежит в PostgreSQL. */
vi.mock('./billing/billingStoreFor', async (importOriginal) => {
  const real = await importOriginal<typeof import('./billing/billingStoreFor')>();
  return {
    ...real,
    billingStoreFor: (...args: Parameters<typeof real.billingStoreFor>) => {
      const store = real.billingStoreFor(...args);
      if (!store) return store;
      return {
        ...store,
        accountOfCandidate: async (...inner: Parameters<typeof store.accountOfCandidate>) => {
          await new Promise((resolve) => setTimeout(resolve, 30));
          return store.accountOfCandidate(...inner);
        },
      };
    },
  };
});

const resources: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const close of resources.splice(0)) await close();
});

async function setup() {
  const directory = mkdtempSync(join(tmpdir(), 'openqareer-interview-start-'));
  const databasePath = join(directory, 'quota.db');
  const candidates = new SqliteCandidateStore({ databasePath, encryptionKey: Buffer.alloc(32, 8) });
  const auth = new AuthService({ databasePath, candidateStore: candidates });
  await auth.seedAccounts([{ username: 'start.candidate', password: 'candidate-password-for-tests', role: 'candidate' }], candidates);
  const login = await auth.login('start.candidate', 'candidate-password-for-tests');
  if (!login) throw new Error('login failed');
  const config: ServerConfig = {
    host: '127.0.0.1', port: 3210, previewToken: 'preview-token-that-is-at-least-thirty-two-characters',
    dataEncryptionKey: Buffer.alloc(32, 8), databasePath, model: 'gpt-5.6-sol', staticRoot: directory, release: 'test',
    logLevel: 'fatal', secureCookies: false, allowedOrigins: ['http://localhost:3000'], seedAccounts: [],
    billingEnforcement: true, cabinetB640Usernames: ['start.candidate'],
  };
  withDatabase(databasePath, (database) => database.exec('UPDATE users SET is_test = 0'));
  activateBasic(databasePath);
  const app = await buildApp({ config, coachProvider: successProvider, candidateStore: candidates, authService: auth, serveStatic: false });
  resources.push(async () => {
    await app.close(); auth.close(); candidates.close(); rmSync(directory, { recursive: true, force: true });
  });
  return { app, headers: { authorization: `Bearer ${login.sessionToken}`, origin: 'http://localhost:3000' } };
}

describe('B859: два одновременных старта тренировки при медленном хранилище денег', { timeout: 30_000 }, () => {
  it('одна сессия и одна списанная единица', async () => {
    const { app, headers } = await setup();
    const start = () => app.inject({
      method: 'POST', url: '/api/v1/candidate/interview-sessions', headers,
      payload: { roleTitle: 'Product manager', mode: 'text' },
    });
    const responses = await Promise.all([start(), start()]);
    expect(responses.map((response) => response.statusCode).sort()).toEqual([201, 409]);
    // Второй старт отказан проверкой текущей сессии, а не потерял тренировку на записи.
    const refused = responses.find((response) => response.statusCode === 409);
    expect(refused?.json().error.code).toBe('interview_session_active');
    const quotas = (await app.inject({ method: 'GET', url: '/api/v1/candidate/billing/quotas', headers })).json().data;
    expect(quotas.quotas.find((item: { key: string }) => item.key === 'interview_trainings')).toMatchObject({ used: 1 });
  });
});
