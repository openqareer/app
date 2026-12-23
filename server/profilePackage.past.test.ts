import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { ProfilePackageStatus, ProfilePackageView } from '../shared/profilePackage';
import { buildApp } from './app';
import { config as baseConfig, noSessions, successProvider } from './appTestHarness';
import type { SessionAuth } from './auth/authService';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import type { PackageLine } from './domain/profilePackage';
import { EMPTY_RESUME_DRAFT, type ResumeDraft } from './domain/resumeDraft';
import { sessionCookieName } from './routes/helpers';

const HOUR = 60 * 60_000;
const ABOUT = 'Веду склад и смену из 9 человек.';
const LINES: PackageLine[] = [
  {
    ...{ id: 'l1', kind: 'about', group: '', text: ABOUT, previous: 'Кладовщик.' },
    ...{ aboutMode: 'all', sourceFactIds: [] },
  },
  { id: 'l2', kind: 'skill', group: '', text: 'Адресное хранение', sourceFactIds: [] },
];

const cleanups: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0)) await cleanup();
});

/** Кандидат рассказал о себе и получил карточку; два кандидата в одной базе. */
async function setup(flagged = ['a.test', 'b.test']) {
  const config = { ...baseConfig, databasePath: ':memory:', cabinetB640Usernames: flagged };
  const store = new SqliteCandidateStore({
    databasePath: ':memory:',
    encryptionKey: config.dataEncryptionKey,
  });
  const people = ['a.test', 'b.test'].map((username) => ({
    ...{ userId: username, username, email: null, displayName: null, isTest: true },
    role: 'candidate' as const,
    candidate: store.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' }),
  }));
  const authService: SessionAuth = {
    ...noSessions,
    authenticate: async (token: string) =>
      people.find(({ username }) => username === token) ?? null,
  };
  const app = await buildApp({
    ...{ config, candidateStore: store, authService, coachProvider: successProvider },
    serveStatic: false,
  });
  cleanups.push(async () => {
    await app.close();
    store.close();
  });
  const id = people[0]!.candidate.id;
  const draft = { ...EMPTY_RESUME_DRAFT } as ResumeDraft;
  store.saveResumeDraft(
    id,
    { ...draft, candidate: { ...draft.candidate, about: 'Кладовщик.' } },
    [],
  );
  const call = (method: 'GET' | 'POST', url: string, payload?: object, who = 'a.test') =>
    app.inject({
      ...{ method, url: `/api/v1/candidate/${url}`, ...(payload ? { payload } : {}) },
      headers: {
        cookie: `${sessionCookieName(false)}=${who}`,
        origin: 'http://localhost:3000',
        'idempotency-key': randomUUID(),
      },
    });
  const tell = async (content: string) => {
    const messageId = randomUUID();
    const response = await app.inject({
      ...{ method: 'POST', url: '/api/v1/coach/turn' },
      headers: {
        cookie: `${sessionCookieName(false)}=a.test`,
        origin: 'http://localhost:3000',
        'idempotency-key': randomUUID(),
      },
      payload: { messageId, content, stage: 'today' },
    });
    expect(response.statusCode).toBe(200);
    return messageId;
  };
  const messageId = await tell('Веду склад, в смене 9 человек.');
  const packageId = store.profilePackages.start(id, messageId, { messageIds: [messageId] })!;
  store.profilePackages.settle(id, packageId, {
    status: 'proposed',
    content: { lines: LINES, droppedFactIds: [], messageIds: [messageId] },
  });
  const conversationId = store.currentConsultantConversation(id, 'today')!.id;
  const database = (store as unknown as { database: DatabaseSync }).database;
  const silent = () => {
    const at = new Date(Date.now() - HOUR).toISOString();
    database.prepare('UPDATE consultant_conversations SET last_message_at = ?').run(at);
    database.prepare('UPDATE profile_packages SET updated_at = ?').run(at);
  };
  const act = (action: string, payload: object = {}, who?: string) =>
    call('POST', `consultant/packages/${packageId}/${action}?from=history`, payload, who);
  const past = async (): Promise<ProfilePackageView[]> => {
    const response = await call('GET', `consultant-history/${conversationId}`);
    expect(response.statusCode).toBe(200);
    return response.json().data.packages;
  };
  return {
    ...{ store, id, packageId, conversationId, call, tell, act, past, silent },
    close: () => store.closeConsultantConversation(id),
    current: () => store.currentConsultantConversation(id, 'today')?.id ?? null,
    profile: () => store.getSnapshot(id).resume!.draft,
  };
}

describe('карточка правок в прошлом разговоре', () => {
  it('не решено: карточка на месте, вносится, отменяется и возвращается; разговор закрыт', async () => {
    const chat = await setup();
    chat.close();
    expect(await chat.past()).toMatchObject([{ id: chat.packageId, status: 'proposed' }]);
    const steps: [string, ProfilePackageStatus][] = [
      ['apply', 'applied'],
      ['revert', 'reverted'],
      ['restore', 'proposed'],
      ['dismiss', 'dismissed'],
    ];
    for (const [action, status] of steps) {
      expect((await chat.act(action)).statusCode).toBe(200);
      expect(await chat.past()).toMatchObject([{ status }]);
      expect(chat.current()).toBeNull();
    }
    expect(chat.profile().candidate.about).toBe('Кладовщик.');
  });

  it('замолчавший разговор: отмена и возврат не делают его снова текущим', async () => {
    const chat = await setup();
    await chat.act('apply');
    chat.silent();
    expect(await chat.past()).toMatchObject([{ status: 'applied', appliedCount: 2 }]);
    expect((await chat.act('revert')).statusCode).toBe(200);
    expect(chat.current()).toBeNull();
    expect((await chat.act('restore')).statusCode).toBe(200);
    expect(chat.current()).toBeNull();
    expect(await chat.past()).toMatchObject([{ status: 'proposed' }]);

    // Новая реплика идёт в новый разговор.
    await chat.tell('Что дальше?');
    expect(chat.current()).not.toBe(chat.conversationId);
    expect(await chat.past()).toMatchObject([{ status: 'proposed' }]);

    // Решение по старой карточке новый разговор не закрывает.
    const fresh = chat.current();
    expect((await chat.act('apply')).statusCode).toBe(200);
    expect(chat.current()).toBe(fresh);
  });

  it('открытый разговор действие из истории не закрывает', async () => {
    const chat = await setup();
    expect((await chat.act('apply')).statusCode).toBe(200);
    expect(chat.current()).toBe(chat.conversationId);
  });

  it('отмена и повторное внесение не трогают написанное позже', async () => {
    const chat = await setup();
    chat.close();
    await chat.act('apply');
    const applied = chat.profile();
    const later = 'Руковожу складом, 12 человек.';
    chat.store.saveResumeDraft(
      chat.id,
      {
        ...applied,
        candidate: { ...applied.candidate, about: later },
        skills: [...applied.skills!, { id: 'own', name: '1С:Склад' }],
      },
      [],
    );
    expect((await chat.act('revert')).statusCode).toBe(200);
    expect(chat.profile().candidate.about).toBe(later);
    expect(chat.profile().skills!.map(({ name }) => name)).toEqual(['1С:Склад']);
    await chat.act('restore');
    expect((await chat.act('apply')).statusCode).toBe(200);
    const { candidate, skills } = chat.profile();
    expect(candidate.about).toContain(later);
    expect(skills!.map(({ name }) => name)).toEqual(['1С:Склад', 'Адресное хранение']);
  });

  it('выбор по строкам виден и здесь', async () => {
    const chat = await setup();
    chat.close();
    expect((await chat.act('draft', { excluded: ['l2'] })).statusCode).toBe(200);
    const [pack] = await chat.past();
    expect(pack!.lines.map(({ kept }) => kept)).toEqual([undefined, { off: true }]);
  });

  it('чужие разговор и карточка недоступны, без нового кабинета ответ прежний', async () => {
    const chat = await setup();
    chat.close();
    const url = `consultant-history/${chat.conversationId}`;
    expect((await chat.call('GET', url, undefined, 'b.test')).statusCode).toBe(404);
    expect((await chat.act('apply', {}, 'b.test')).statusCode).toBe(404);
    const old = await setup([]);
    old.close();
    const response = await old.call('GET', `consultant-history/${old.conversationId}`);
    expect(response.json().data).not.toHaveProperty('packages');
  });
});
