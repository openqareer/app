import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import { config as baseConfig, noSessions, successProvider } from './appTestHarness';
import type { SessionAuth } from './auth/authService';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import { EMPTY_RESUME_DRAFT, type ResumeDraft } from './domain/resumeDraft';
import { sessionCookieName } from './routes/helpers';

const cleanups: Array<() => Promise<void> | void> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0)) await cleanup();
});

const place = (id: string, employer: string, patch: object = {}) => ({
  id,
  chronologyMemoryId: `manual-${id}`,
  title: 'Кладовщик',
  employer,
  startDate: '2021-01',
  current: true,
  bulletMemoryIds: [],
  ...patch,
});

async function setup() {
  const config = { ...baseConfig, databasePath: ':memory:' };
  const store = new SqliteCandidateStore({
    databasePath: ':memory:',
    encryptionKey: config.dataEncryptionKey,
  });
  const candidate = store.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  const candidateId = candidate.id;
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
    coachProvider: successProvider,
    serveStatic: false,
  });
  cleanups.push(async () => {
    await app.close();
    store.close();
  });
  const headers = {
    cookie: `${sessionCookieName(false)}=ok`,
    origin: 'http://localhost:3000',
  };
  const save = async (draft: object): Promise<ResumeDraft> => {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/v1/candidate/resume',
      headers,
      payload: draft,
    });
    expect(response.statusCode).toBe(200);
    return response.json().data.draft;
  };
  const revertLast = async (section: string) => {
    const history = await app.inject({
      method: 'GET',
      url: '/api/v1/candidate/profile/history',
      headers,
    });
    const entries: { id: string; section: string; revertedAt: string | null }[] =
      history.json().data.entries;
    const entry = entries.find((item) => item.section === section && !item.revertedAt);
    const response = await app.inject({
      method: 'POST',
      url: `/api/v1/candidate/profile/history/${entry!.id}/revert`,
      headers,
      payload: {},
    });
    expect(response.statusCode).toBeLessThan(300);
  };
  const memory = () => store.getSnapshot(candidateId).memory;
  const words = () => memory().map((item) => item.statement);
  const draft = () => store.getSnapshot(candidateId).resume!.draft;
  /** Что консультант знает о кандидате на следующем ходе. */
  const known = () => {
    const started = store.startTurn(candidateId, randomUUID(), {
      messageId: randomUUID(),
      content: 'Что улучшить в профиле?',
      phase: 'discovery',
    });
    if (started.state !== 'ready') throw new Error('turn_not_ready');
    return JSON.stringify(started.input.knowledgeContext);
  };
  return { store, candidateId, save, revertLast, memory, words, draft, known };
}

const withPlaces = (...experience: object[]) => ({ ...EMPTY_RESUME_DRAFT, experience });

describe('память идёт за профилем', () => {
  it('удалённое место уходит из памяти вместе со строками, «Отменить» возвращает всё', async () => {
    const { store, candidateId, save, memory, words, draft, known } = await setup();
    await save(withPlaces(place('north', 'Склад Север'), place('south', 'Склад Юг')));
    store.addManualExperienceFact(candidateId, 'line-s', 'Сократил ошибки на 40 %.', 'south');
    store.addManualExperienceFact(candidateId, 'line-n', 'Обучил 4 новичков.', 'north');
    const before = draft();
    const wasMemory = memory().map(({ id, status, statement }) => ({ id, status, statement }));

    await save({ ...before, experience: [before.experience[0]] });
    expect(words().join('\n')).not.toMatch(/Склад Юг|ошибки на 40/u);
    expect(words().join('\n')).toMatch(/Склад Север[\s\S]*Обучил 4/u);
    expect(known()).not.toContain('Склад Юг');

    await save(before);
    expect(draft().experience).toEqual(before.experience);
    expect(memory().map(({ id, status, statement }) => ({ id, status, statement }))).toEqual(
      wasMemory,
    );
  });

  it('две правки места оставляют одну запись, откат из «Истории» возвращает прежнюю', async () => {
    const { save, revertLast, words, draft } = await setup();
    let saved = await save(withPlaces(place('north', 'Склад Север')));
    const first = saved.experience[0]!.chronologyMemoryId;
    for (const title of ['Старший кладовщик', 'Начальник смены']) {
      saved = await save(withPlaces({ ...saved.experience[0], title }));
    }
    const records = () => words().filter((text) => text.startsWith('Место работы'));
    expect(records()).toHaveLength(1);
    expect(records()[0]).toContain('Начальник смены');

    await revertLast('experience');
    await revertLast('experience');
    expect(records()).toHaveLength(1);
    expect(records()[0]).toContain('Кладовщик');
    expect(draft().experience[0]!.chronologyMemoryId).toBe(first);
  });

  it('удаление места возвращается и из «Истории»', async () => {
    const { save, revertLast, words, draft } = await setup();
    const saved = await save(withPlaces(place('north', 'Склад Север')));
    await save({ ...saved, experience: [] });
    expect(words()).toEqual([]);
    await revertLast('experience');
    expect(draft().experience[0]!.employer).toBe('Склад Север');
    expect(words().join()).toContain('Склад Север');
  });

  it('правка места из импорта заменяет и запись импорта', async () => {
    const { store, candidateId, save, words, known } = await setup();
    const imported = 'imp0123456789-exp-1';
    store.addManualExperienceFact(candidateId, imported, 'Кладовщик — Склад Север (2021 — ?)');
    const saved = await save(
      withPlaces(place('north', 'Склад Север', { chronologyMemoryId: imported })),
    );
    await save(withPlaces({ ...saved.experience[0], title: 'Начальник смены' }));
    expect(words()).toHaveLength(1);
    expect(words()[0]).toContain('Начальник смены');
    expect(known()).not.toContain('Склад Север (2021');
  });

  it('слова кандидата о месте при правке должности остаются', async () => {
    const { store, candidateId, save, words } = await setup();
    store.addManualExperienceFact(candidateId, 'told', 'Вёл склад Север с 2021 года.');
    const saved = await save(
      withPlaces(place('north', 'Склад Север', { chronologyMemoryId: 'told' })),
    );
    await save(withPlaces({ ...saved.experience[0], title: 'Начальник смены' }));
    expect(words()).toContain('Вёл склад Север с 2021 года.');
  });

  it('уже накопленную запись об удалённом месте консультант не видит', async () => {
    const { store, candidateId, save, words, known } = await setup();
    const saved = await save(withPlaces(place('north', 'Склад Север')));
    const stale = 'Место работы\nДолжность: Директор\nРаботодатель: Чужой завод';
    store.addManualExperienceFact(candidateId, 'stale', stale);
    await save(saved);
    expect(words()).toContain(stale);
    expect(known()).toContain('Склад Север');
    expect(known()).not.toContain('Чужой завод');
  });

  it('строку удалённого места, накопленную раньше, консультант не видит, «Отменить» возвращает', async () => {
    const { store, candidateId, save, revertLast, words, draft, known } = await setup();
    await save(withPlaces(place('north', 'Склад Север')));
    // До B930 удаление места оставляло его строку в памяти обычным фактом.
    store.addManualExperienceFact(candidateId, 'old-line', 'Сократил ошибки на 47 %.');
    expect(known()).toContain('ошибки на 47');
    const south = place('south', 'Склад Юг', { bulletMemoryIds: ['old-line'] });
    store.profileChangeLog.record({
      ...{ id: randomUUID(), candidateId, actor: 'candidate', section: 'experience', itemId: 'south' },
      ...{ label: 'Кладовщик · Склад Юг', applied: '', commandId: null },
      previous: JSON.stringify(south),
      createdAt: new Date(Date.now() + 1000).toISOString(),
    });
    expect(known()).not.toContain('ошибки на 47');
    expect(words()).toContain('Сократил ошибки на 47 %.');

    await revertLast('experience');
    expect(draft().experience.at(-1)!.bulletMemoryIds).toEqual(['old-line']);
    expect(known()).toContain('ошибки на 47');
  });
});
