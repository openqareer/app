import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { ApplicationChatSync } from '../shared/applicationChat';
import { isSilentResponse } from '../shared/silentResponses';
import { buildApp } from './app';
import { apps, config, noSessions, stores, successProvider } from './appTestHarness';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';

/** B942: сообщение компании — это ответ, такой отклик сам в архив не уходит. */
const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

type SilentRow = Parameters<typeof isSilentResponse>[0];
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
const theirs = { from: 'employer' as const, text: 'Добрый день!', sentAt: daysAgo(39) };
const mine = { from: 'candidate' as const, text: 'Здравствуйте', sentAt: daysAgo(40) };

async function stageAfterReading(chat: Partial<ApplicationChatSync> | null) {
  return (await setup(chat, true, 40)).stageAfterReading();
}

async function setup(
  chat: Partial<ApplicationChatSync> | null,
  silentArchive: boolean,
  sent: number,
) {
  const dir = mkdtempSync(join(tmpdir(), 'oq-silent-'));
  dirs.push(dir);
  const databasePath = join(dir, 'app.sqlite');
  const store = new SqliteCandidateStore({ databasePath, encryptionKey: config.dataEncryptionKey });
  stores.push(store);
  const candidate = store.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  const application = store.createApplication(candidate.id, {
    stage: 'applied',
    occurredAt: daysAgo(sent),
    vacancy: {
      title: 'Аналитик',
      company: 'FinCloud',
      url: 'https://hh.ru/vacancy/120000001',
      source: 'other' as const,
    },
  });
  const app = await buildApp({
    config: { ...config, databasePath, silentArchive },
    coachProvider: successProvider,
    candidateStore: store,
    authService: noSessions,
    serveStatic: false,
  });
  apps.push(app);
  const headers = {
    authorization: `Bearer ${candidate.accessToken}`,
    origin: 'http://localhost:3000',
  };
  const base = '/api/v1/candidate/applications';
  if (chat) {
    const payload = {
      chatId: '5100000001',
      listCount: 2,
      listArchived: false,
      unread: false,
      unreadAt: null,
      history: null,
      ...chat,
    };
    const saved = await app.inject({
      method: 'PUT',
      url: `${base}/${application.id}/chat`,
      headers,
      payload,
    });
    expect(saved.statusCode, saved.body).toBe(200);
  }
  const stage = () => store.getApplication(candidate.id, application.id)?.stage;
  const list = async () =>
    (await app.inject({ method: 'GET', url: base, headers })).json().data as SilentRow[];
  return {
    stage,
    list,
    openToday: () =>
      app.inject({ method: 'GET', url: '/api/v1/candidate/today?tz=Europe%2FMoscow', headers }),
    restore: () =>
      app.inject({
        method: 'POST',
        url: `${base}/${application.id}/restore`,
        headers,
        payload: { expectedVersion: store.getApplication(candidate.id, application.id)?.version },
      }),
    stageAfterReading: async () => (await list(), stage()),
    archiveByButton: () =>
      app.inject({ method: 'POST', url: `${base}/silent/archive`, headers, payload: {} }),
  };
}

const history = (...messages: (typeof mine | typeof theirs)[]) => ({
  history: { closed: false, messages },
});

describe('автоархив и переписка (B942)', () => {
  it('оставляет отклик, по которому компания писала', async () => {
    expect(await stageAfterReading(history(mine, theirs))).toBe('applied');
  });

  it('оставляет отклик, даже если после компании ответил кандидат', async () => {
    const later = { ...mine, sentAt: daysAgo(38) };
    expect(await stageAfterReading(history(theirs, later))).toBe('applied');
  });

  it('убирает отклик, где в переписке только сообщения кандидата', async () => {
    expect(await stageAfterReading(history(mine))).toBe('archived');
  });

  it('убирает отклик без переписки', async () => {
    expect(await stageAfterReading(null)).toBe('archived');
  });

  it('оставляет отклик, пока переписка не прочитана и слово компании не исключено', async () => {
    expect(await stageAfterReading({ unread: true, unreadAt: daysAgo(39) })).toBe('applied');
    expect(await stageAfterReading({})).toBe('applied');
  });
});

describe('строка «без ответа» и переписка (B942)', () => {
  it.each([
    ['компания писала', history(mine, theirs), 0, 'applied'],
    ['писал только кандидат', history(mine), 1, 'archived'],
    ['переписки нет', null, 1, 'archived'],
  ])('%s', async (_name, chat, counted, stage) => {
    const row = await setup(chat, false, 20);
    expect((await row.list()).filter((item) => isSilentResponse(item))).toHaveLength(counted);
    await row.archiveByButton();
    expect(row.stage()).toBe(stage);
  });
});

describe('путь отклика через архив (B942)', () => {
  it('уходит при открытии списка, виден в архиве, возвращается и сам обратно не уходит', async () => {
    const row = await setup(null, true, 40);
    const [archived] = await row.list();
    expect(archived).toMatchObject({ stage: 'archived', archiveReason: 'stale' });

    const restored = await row.restore();
    expect(restored.statusCode, restored.body).toBe(200);
    expect((await row.list())[0]).toMatchObject({ stage: 'applied' });
    await row.openToday();
    await row.list();
    expect(row.stage()).toBe('applied');
  });
});
