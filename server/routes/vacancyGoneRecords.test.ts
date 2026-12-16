/**
 * B878: чистка удаляет закрытую вакансию совсем. Здесь в базе нет ни вакансии,
 * ни её карточки, ни кластера, а записи человека о ней есть.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { config as baseConfig, noSessions } from '../appTestHarness';
import type { SessionAuth } from '../auth/authService';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { output, turnRequest } from '../data/sqliteTestHarness';
import {
  createRig,
  headersFor,
  runFrom,
  startRun,
  CURRENT_PATH,
} from './roleSkillAssessmentRouteTestRig';

const cleanups: Array<() => Promise<void> | void> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

const KEY = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1';
const HH_URL = 'https://hh.ru/vacancy/777000';

async function setup() {
  const directory = mkdtempSync(join(tmpdir(), 'oq-vacancy-gone-'));
  const config = {
    ...baseConfig,
    databasePath: join(directory, 't.sqlite'),
    cabinetB640Usernames: ['a.test'],
  };
  const store = new SqliteCandidateStore({
    databasePath: config.databasePath,
    encryptionKey: config.dataEncryptionKey,
  });
  const candidate = store.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  const principal = {
    userId: 'u',
    username: 'a.test',
    email: null,
    displayName: null,
    role: 'candidate' as const,
    isTest: true,
    candidate,
  };
  const authService: SessionAuth = {
    ...noSessions,
    authenticate: async (token: string) => (token === 'ok' ? principal : null),
  };
  const app = await buildApp({
    config,
    candidateStore: store,
    authService,
    coachProvider: {} as never,
    serveStatic: false,
  });
  cleanups.push(
    () => rmSync(directory, { recursive: true, force: true }),
    () => store.close(),
    () => app.close(),
  );
  const call = (method: 'GET' | 'PUT', url: string, payload?: object) =>
    app.inject({
      method,
      url: `/api/v1/candidate/${url}`,
      headers: { authorization: 'Bearer ok', origin: 'http://localhost:3000' },
      ...(payload ? { payload } : {}),
    });
  return { store, candidateId: candidate.id, call };
}

function applied(store: SqliteCandidateStore, candidateId: string): string {
  return store.createApplication(candidateId, {
    clusterId: 'cluster-gone',
    stage: 'applied',
    manualVacancy: {
      title: 'Head of Platform',
      company: 'CloudScale Inc',
      url: HH_URL,
      source: 'hh.ru',
    },
  }).id;
}

describe('вакансии, её карточки и кластера в базе нет', () => {
  it('отклик, статистика, чат отклика и дневник открываются', async () => {
    const { store, candidateId, call } = await setup();
    const id = applied(store, candidateId);
    const saved = await call('PUT', `applications/${id}/chat`, {
      chatId: '42',
      listCount: 1,
      listArchived: false,
      unread: false,
      unreadAt: null,
      history: {
        closed: false,
        messages: [{ from: 'employer', text: 'Когда созвон?', sentAt: '2026-12-10T10:00:00.000Z' }],
      },
    });
    expect(saved.statusCode).toBe(200);
    const chat = await call('GET', `applications/${id}/chat`);
    expect(chat.statusCode).toBe(200);
    expect(chat.body).toContain('Когда созвон?');
    expect((await call('GET', 'application-chats')).statusCode).toBe(200);
    const applications = await call('GET', 'applications');
    expect(applications.body).toContain('CloudScale Inc');
    const funnel = await call('GET', 'applications/funnel');
    expect(funnel.statusCode).toBe(200);
    expect((await call('GET', 'career-diary')).statusCode).toBe(200);
  });

  it('история консультанта открывается, кнопки письма нет и пустого места тоже', async () => {
    const { store, candidateId, call } = await setup();
    const started = store.startTurn(candidateId, KEY, { ...turnRequest, stage: 'today' });
    if (started.state !== 'ready') throw new Error('expected a ready turn');
    store.completeTurn(candidateId, KEY, {
      ...output,
      result: {
        ...output.result,
        actionProposals: [
          {
            kind: 'cover_letter.draft',
            objective: 'Написать письмо по вакансии',
            evidenceRefs: ['market:hh:777000'],
            acceptanceCriteria: ['Письмо готово'],
            expectedSignal: 'Ответ работодателя',
            measureAfter: '2026-12-20',
            risk: 'read_only',
          },
        ],
      },
    } as never);
    const current = await call('GET', 'consultant/current?stage=today');
    expect(current.statusCode).toBe(200);
    expect(current.json().data.messages).toHaveLength(2);
    expect(current.json().data.replies).toEqual([]);
  });
});

describe('разбор роли, чьих вакансий больше нет', () => {
  it('открывается с теми же числами', async () => {
    const rig = await createRig(8);
    const run = await startRun(rig);
    rig.getMatchedVacanciesAsync.mockResolvedValue([]);
    const current = await rig.app.inject({
      method: 'GET',
      url: CURRENT_PATH,
      headers: headersFor(rig.candidate),
    });
    expect(current.statusCode).toBe(200);
    expect(runFrom(current)).toEqual(run);
  });
});
