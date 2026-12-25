import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { ChatMessage } from '../shared/applicationChat';
import { buildApp } from './app';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import { apps, config, noSessions, stores, successProvider } from './appTestHarness';

/** B942: ответ компании стоит первым делом на «Сегодня», отказ делом не становится. */
const ORIGIN = { origin: 'http://localhost:3000' };
const DAY = 86_400_000;
const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();

async function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'oq-reply-'));
  dirs.push(dir);
  const databasePath = join(dir, 'app.sqlite');
  const store = new SqliteCandidateStore({ databasePath, encryptionKey: config.dataEncryptionKey });
  stores.push(store);
  const owner = store.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  const app = await buildApp({
    config: { ...config, databasePath },
    coachProvider: successProvider,
    candidateStore: store,
    authService: noSessions,
    serveStatic: false,
  });
  apps.push(app);
  const call = async (method: 'GET' | 'PUT' | 'POST' | 'PATCH', url: string, payload?: object) => {
    const res = await app.inject({
      method,
      url,
      headers: { authorization: `Bearer ${owner.accessToken}`, ...ORIGIN },
      payload,
    });
    expect(res.statusCode, `${method} ${url} ${res.body}`).toBeLessThan(300);
    return res.json().data;
  };
  const send = async (company: string, daysAgo = 2) =>
    call('POST', '/api/v1/candidate/applications', {
      manualVacancy: {
        title: 'Head of Platform',
        company,
        source: 'other',
        url: `https://hh.ru/vacancy/${company.length}${daysAgo}00001`,
      },
      stage: 'applied',
      occurredAt: ago(daysAgo),
    });
  const move = (row: { id: string; version: number }, stage: string) =>
    call('PATCH', `/api/v1/candidate/applications/${row.id}`, {
      stage,
      expectedVersion: row.version,
    });
  const chat = (id: string, messages: readonly ChatMessage[]) =>
    call('PUT', `/api/v1/candidate/applications/${id}/chat`, {
      chatId: '5100000001',
      listCount: messages.length,
      listArchived: false,
      unread: false,
      unreadAt: null,
      history: { closed: false, messages },
    });
  const queue = async () => (await call('GET', '/api/v1/candidate/today?tz=Europe%2FMoscow')).queue;
  return { call, send, move, chat, queue };
}

const employer = (text: string, days = 0): ChatMessage => ({
  from: 'employer',
  text,
  sentAt: ago(days),
});
const mine = (days = 0): ChatMessage => ({
  from: 'candidate',
  text: 'Здравствуйте',
  sentAt: ago(days),
});

describe('ответ компании на «Сегодня» (B942)', () => {
  it('ставит приглашение первым делом', async () => {
    const { send, move, queue } = await setup();
    await send('Молчащая', 7);
    const invited = await move(await send('Вектор Банк'), 'responded');
    expect((await queue())[0]).toMatchObject({ applicationId: invited.id, reply: 'responded' });
  });

  it('называет приглашение на интервью без назначенного времени', async () => {
    const { send, move, queue } = await setup();
    const invited = await move(await send('Вектор Банк'), 'interview');
    expect((await queue())[0]).toMatchObject({ applicationId: invited.id, reply: 'interview' });
  });

  it('поднимает приглашение у отклика, вернувшегося из архива', async () => {
    const { call, send, queue } = await setup();
    const row = await send('Вектор Банк', 30);
    await call('POST', '/api/v1/candidate/applications/silent/archive', {});
    expect(await queue()).toEqual([]);
    await call('PUT', `/api/v1/candidate/applications/${row.id}/hh-state`, {
      lastState: 'INVITATION',
    });
    expect((await queue())[0]).toMatchObject({ applicationId: row.id, reply: 'responded' });
  });

  it('ставит вопрос и сообщение из переписки, пока кандидат не ответил', async () => {
    const { send, chat, queue } = await setup();
    const row = await send('Вектор Банк');
    await chat(row.id, [mine(1), employer('Когда вам удобно созвониться?')]);
    expect((await queue())[0]).toMatchObject({ applicationId: row.id, reply: 'question' });
    await chat(row.id, [mine(1), employer('Пришлём задание в понедельник.')]);
    expect((await queue())[0]).toMatchObject({ applicationId: row.id, reply: 'message' });
    await chat(row.id, [mine(1), employer('Пришлём задание.', 0.5), mine()]);
    expect(await queue()).toEqual([]);
  });

  it('не делает делом отказ, даже с сообщением компании', async () => {
    const { send, move, chat, queue } = await setup();
    const row = await send('Вектор Банк');
    await chat(row.id, [employer('К сожалению, мы выбрали другого кандидата.')]);
    await move(row, 'rejected');
    expect(await queue()).toEqual([]);
  });

  it('не держит делом ответ старше двух недель', async () => {
    const { send, chat, queue } = await setup();
    const row = await send('Вектор Банк');
    await chat(row.id, [employer('Когда вам удобно созвониться?', 20)]);
    expect(await queue()).toEqual([]);
  });
});
