import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { ApplicationNote } from '../../shared/applicationNote';
import { buildApp } from '../app';
import { config as baseConfig, noSessions } from '../appTestHarness';
import type { SessionAuth } from '../auth/authService';
import type { AuthPrincipal } from '../auth/authTypes';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';

type App = Awaited<ReturnType<typeof buildApp>>;
const cleanups: Array<() => Promise<void> | void> = [];
const ORIGIN = 'http://localhost:3000';
const ALL = '/api/v1/candidate/b640/application-notes';

afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

async function setup() {
  const directory = mkdtempSync(join(tmpdir(), 'oq-notes-'));
  const config = {
    ...baseConfig,
    databasePath: join(directory, 'test.sqlite'),
    cabinetB640Usernames: ['flagged.test', 'other.test'],
  };
  const candidateStore = new SqliteCandidateStore({
    databasePath: config.databasePath,
    encryptionKey: config.dataEncryptionKey,
  });
  const principal = (username: string): AuthPrincipal => ({
    userId: `user-${username}`,
    username,
    email: null,
    displayName: null,
    role: 'candidate',
    isTest: true,
    candidate: candidateStore.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' }),
  });
  const principals = {
    flagged: principal('flagged.test'),
    other: principal('other.test'),
    plain: principal('plain.test'),
  };
  const sessions = new Map(Object.entries(principals).map(([key, value]) => [key, value]));
  const authService: SessionAuth = {
    ...noSessions,
    authenticate: async (token: string) => sessions.get(token) ?? null,
  };
  const app = await buildApp({
    config,
    candidateStore,
    authService,
    coachProvider: {} as never,
    serveStatic: false,
  });
  cleanups.push(
    () => rmSync(directory, { recursive: true, force: true }),
    () => candidateStore.close(),
    () => app.close(),
  );
  const candidateId = principals.flagged.candidate!.id;
  const application = (notes: string | null = null) => {
    const created = candidateStore.createApplication(candidateId, {
      stage: 'applied',
      vacancy: { title: 'Операционный директор', company: 'Север', url: '', source: 'manual' },
    });
    if (notes === null) return created;
    return candidateStore.patchApplication(candidateId, created.id, {
      notes,
      expectedVersion: created.version,
    });
  };
  return { app, candidateStore, candidateId, application };
}

function call(app: App, method: string, url: string, token?: string, payload?: unknown) {
  return app.inject({
    method: method as 'GET',
    url,
    headers: { origin: ORIGIN, ...(token ? { cookie: `openqareer_session=${token}` } : {}) },
    ...(payload ? { payload: payload as object } : {}),
  });
}

const list = async (app: App, token = 'flagged') =>
  (await call(app, 'GET', ALL, token)).json().data as ApplicationNote[];

describe('B851: заметки к отклику', () => {
  it('без флага кабинета и без сессии адреса нет', async () => {
    const { app } = await setup();
    expect((await call(app, 'GET', ALL, 'plain')).statusCode).toBe(404);
    expect((await call(app, 'GET', ALL)).statusCode).toBe(404);
  });

  it('прежнее поле notes становится первой заметкой один раз и остаётся на месте', async () => {
    const { app, candidateStore, candidateId, application } = await setup();
    const created = application('Спросить про бюджет');
    const first = await list(app);
    const second = await list(app);
    expect(first).toHaveLength(1);
    expect(second).toEqual(first);
    expect(first[0]).toMatchObject({
      applicationId: created.id,
      body: 'Спросить про бюджет',
      afterInterview: false,
    });
    expect(candidateStore.getApplication(candidateId, created.id)!.notes).toBe(
      'Спросить про бюджет',
    );
  });

  it('добавить, поправить, удалить; новые сверху', async () => {
    const { app, application } = await setup();
    const { id } = application();
    const url = `/api/v1/candidate/b640/applications/${id}/notes`;
    const one = (await call(app, 'POST', url, 'flagged', { body: 'первая' })).json().data;
    await call(app, 'POST', url, 'flagged', { body: 'вторая' });
    expect((await list(app)).map((note) => note.body)).toEqual(['вторая', 'первая']);
    const patched = await call(app, 'PATCH', `${ALL}/${one.id}`, 'flagged', { body: 'исправил' });
    expect(patched.json().data.body).toBe('исправил');
    expect((await call(app, 'DELETE', `${ALL}/${one.id}`, 'flagged')).statusCode).toBe(204);
    expect((await list(app)).map((note) => note.body)).toEqual(['вторая']);
    expect((await call(app, 'POST', url, 'flagged', { body: '   ' })).statusCode).toBe(422);
  });

  it('чужой отклик и чужая заметка не видны и не меняются', async () => {
    const { app, application } = await setup();
    const { id } = application('секрет');
    const [mine] = await list(app);
    const url = `/api/v1/candidate/b640/applications/${id}/notes`;
    expect((await call(app, 'POST', url, 'other', { body: 'x' })).statusCode).toBe(404);
    expect(await list(app, 'other')).toEqual([]);
    const patched = await call(app, 'PATCH', `${ALL}/${mine!.id}`, 'other', { body: 'x' });
    expect(patched.statusCode).toBe(404);
    expect((await call(app, 'DELETE', `${ALL}/${mine!.id}`, 'other')).statusCode).toBe(404);
    expect((await list(app))[0]!.body).toBe('секрет');
  });

  it('удалённая перенесённая заметка не возвращается, поле notes очищено', async () => {
    const { app, candidateStore, candidateId, application } = await setup();
    const { id } = application('старая');
    const [note] = await list(app);
    await call(app, 'DELETE', `${ALL}/${note!.id}`, 'flagged');
    expect(await list(app)).toEqual([]);
    expect(candidateStore.getApplication(candidateId, id)!.notes).toBeNull();
  });

  it('после собеседования новая заметка помечена; заметки есть в выгрузке', async () => {
    const { app, candidateStore, candidateId, application } = await setup();
    const { id } = application();
    candidateStore.createApplicationInterview(candidateId, id, {
      round: 1,
      scheduledAt: '2026-01-10T10:00:00.000Z',
    });
    const url = `/api/v1/candidate/b640/applications/${id}/notes`;
    const added = (await call(app, 'POST', url, 'flagged', { body: 'прошло' })).json().data;
    expect(added.afterInterview).toBe(true);
    const exported = candidateStore.exportCandidate(candidateId);
    expect(exported.tracker.applicationNotes).toEqual([added]);
  });
});
