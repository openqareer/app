import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { ApplicationChatSync } from '../shared/applicationChat';
import { buildApp } from './app';
import { apps, config, noSessions, stores, successProvider } from './appTestHarness';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';

/** B942: сообщение компании — это ответ, такой отклик сам в архив не уходит. */
const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
const theirs = { from: 'employer' as const, text: 'Добрый день!', sentAt: daysAgo(39) };
const mine = { from: 'candidate' as const, text: 'Здравствуйте', sentAt: daysAgo(40) };

async function stageAfterReading(chat: Partial<ApplicationChatSync> | null) {
  const dir = mkdtempSync(join(tmpdir(), 'oq-silent-'));
  dirs.push(dir);
  const databasePath = join(dir, 'app.sqlite');
  const store = new SqliteCandidateStore({ databasePath, encryptionKey: config.dataEncryptionKey });
  stores.push(store);
  const candidate = store.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  const application = store.createApplication(candidate.id, {
    stage: 'applied',
    occurredAt: daysAgo(40),
    vacancy: {
      title: 'Аналитик',
      company: 'FinCloud',
      url: 'https://hh.ru/vacancy/120000001',
      source: 'other' as const,
    },
  });
  const app = await buildApp({
    config: { ...config, databasePath, silentArchive: true },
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
  await app.inject({ method: 'GET', url: base, headers });
  return store.getApplication(candidate.id, application.id)?.stage;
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
