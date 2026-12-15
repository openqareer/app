import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import type { ServerConfig } from '../config';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { AuthService } from '../auth/authService';
import { ensureUserRegionSchema, SqliteUserRegionStore } from '../auth/userRegion/userRegionStore';

/** B861: сводка регионов в админке — только числа, только администратору. */
const ADMIN = { username: 'admin.test', password: 'admin-password-for-tests' };
const CANDIDATE = { username: 'candidate.test', password: 'candidate-password-for-tests' };
type App = Awaited<ReturnType<typeof buildApp>>;
const resources: Array<{
  app: App;
  auth: AuthService;
  candidates: SqliteCandidateStore;
  directory: string;
}> = [];

afterEach(async () => {
  for (const r of resources.splice(0)) {
    await r.app.close();
    r.auth.close();
    r.candidates.close();
    rmSync(r.directory, { recursive: true, force: true });
  }
});

async function createApp(): Promise<{ app: App; databasePath: string }> {
  const directory = mkdtempSync(join(tmpdir(), 'openqareer-admin-region-'));
  const databasePath = join(directory, 'app.db');
  const candidates = new SqliteCandidateStore({ databasePath, encryptionKey: Buffer.alloc(32, 8) });
  const auth = new AuthService({ databasePath });
  await auth.seedAccounts(
    [
      { ...ADMIN, role: 'admin' as const },
      { ...CANDIDATE, role: 'candidate' as const },
    ],
    candidates,
  );
  const config: ServerConfig = {
    host: '127.0.0.1',
    port: 3210,
    openAIKey: 'x',
    openRouterKey: 'x',
    previewToken: 'preview-token-that-is-at-least-thirty-two-characters',
    dataEncryptionKey: Buffer.alloc(32, 8),
    databasePath,
    model: 'gpt-5.6-sol',
    staticRoot: directory,
    release: 'test',
    logLevel: 'fatal',
    secureCookies: false,
    allowedOrigins: ['http://localhost:3000'],
    seedAccounts: [],
  };
  const app = await buildApp({
    config,
    coachProvider: {
      async createTurn() {
        throw new Error('no model');
      },
    },
    candidateStore: candidates,
    authService: auth,
    serveStatic: false,
  });
  resources.push({ app, auth, candidates, directory });
  return { app, databasePath };
}

async function signIn(app: App, account: { username: string; password: string }): Promise<string> {
  const response = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    headers: { origin: 'http://localhost:3000' },
    payload: account,
  });
  return String(response.headers['set-cookie']).split(';')[0];
}


function seedAssessments(databasePath: string): void {
  const db = new DatabaseSync(databasePath);
  ensureUserRegionSchema(db);
  const store = new SqliteUserRegionStore(db);
  const at = '2026-12-15T10:00:00.000Z';
  const state = (region: 'ru' | 'eu') => ({ region, since: at, pendingRegion: null, pendingSince: null, pendingCount: 0, pendingLastDay: null });
  const ids = ['a', 'b', 'c'];
  for (const id of ids) db.prepare('INSERT OR IGNORE INTO candidates (id, token_hash, data_class, locale, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)').run(id, `hash-${id}`, 'personal', 'ru-RU', at, at);
  store.write('a', { region: 'ru', probabilityRu: 90, ruleVersion: 'r1', fired: [], contested: false, evaluatedAt: at, state: state('ru') });
  store.write('b', { region: 'eu', probabilityRu: 4, ruleVersion: 'r1', fired: ['profile:non-ru'], contested: false, evaluatedAt: at, state: state('eu') });
  store.write('c', { region: 'ru', probabilityRu: 30, ruleVersion: 'r1', fired: [], contested: true, evaluatedAt: at, state: state('ru') });
  db.close();
}

describe('admin user region summary (B861)', () => {
  it('закрыта для кандидата и без входа', async () => {
    const { app } = await createApp();
    const url = '/api/v1/admin/user-region-summary';
    expect((await app.inject({ method: 'GET', url })).statusCode).toBe(401);
    const denied = await app.inject({ method: 'GET', url, headers: { cookie: await signIn(app, CANDIDATE) } });
    expect(denied.statusCode).toBe(403);
  });

  it('отдаёт только числа', async () => {
    const { app, databasePath } = await createApp();
    seedAssessments(databasePath);
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/user-region-summary',
      headers: { cookie: await signIn(app, ADMIN) },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().data).toEqual({ ru: 2, eu: 1, contested: 1, total: 3 });
    expect(response.body).not.toMatch(/"a"|"b"|"c"|profile/u);
  });
});
