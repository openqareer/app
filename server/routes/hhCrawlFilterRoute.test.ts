import { describe, expect, it, beforeEach } from 'vitest';
import { buildApp } from '../app';
import { apps, config, noSessions, stores, successProvider } from '../appTestHarness';
import { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { createHhCrawlSettings } from '../vacancies/hhCrawlSettings';
import type { AuthPrincipal, SessionAuth } from '../auth/authService';

const adminPrincipal: AuthPrincipal = {
  userId: 'admin-1',
  username: 'admin.test',
  email: null,
  displayName: null,
  role: 'admin',
  isTest: true,
  candidate: null,
};

const adminSessions: SessionAuth = {
  ...noSessions,
  authenticate: async (token: string) => {
    if (token === 'admin-session') return adminPrincipal;
    return token === 'candidate-session' ? candidatePrincipal : null;
  },
};

const candidatePrincipal: AuthPrincipal = {
  ...adminPrincipal,
  userId: 'candidate-1',
  username: 'candidate.test',
  role: 'candidate',
};

const headers = { authorization: 'Bearer admin-session' };

async function createApp(settings = createHhCrawlSettings({ databasePath: ':memory:' })) {
  const candidateStore = new SqliteCandidateStore({
    databasePath: ':memory:',
    encryptionKey: config.dataEncryptionKey,
  });
  const app = await buildApp({
    config,
    coachProvider: successProvider,
    candidateStore,
    authService: adminSessions,
    hhCrawlSettings: settings,
    serveStatic: false,
  });
  apps.push(app);
  stores.push(candidateStore);
  return app;
}

describe('фильтр веера обхода hh.ru', () => {
  let app: Awaited<ReturnType<typeof createApp>>;

  beforeEach(async () => {
    app = await createApp();
  });

  it('справочник ролей закрыт от неадминистратора', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/v1/admin/hh-crawl-filter' });

    expect(response.statusCode).toBe(401);
  });

  it('администратор читает все категории и текущий выбор', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/hh-crawl-filter',
      headers,
    });

    expect(response.statusCode).toBe(200);
    const { data } = response.json();
    expect(data.categories).toHaveLength(27);
    expect(data.selectedRoleIds.length).toBeGreaterThan(25);
    expect(data.selectedRoleIds).toContain('26');
    expect(data.searchPeriodDays).toBe(30);
    const it11 = data.categories.find((c: { id: string }) => c.id === '11');
    expect(it11.name).toBe('Информационные технологии');
    expect(it11.roles).toHaveLength(25);
  });

  it('владелец меняет набор ролей множественным выбором', async () => {
    const saved = await app.inject({
      method: 'PUT',
      url: '/api/v1/admin/hh-crawl-filter',
      headers,
      payload: { roleIds: ['96', '124', '160'], searchPeriodDays: 14 },
    });

    expect(saved.statusCode).toBe(200);
    const read = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/hh-crawl-filter',
      headers,
    });
    expect(read.json().data.selectedRoleIds).toEqual(['96', '124', '160']);
    expect(read.json().data.searchPeriodDays).toBe(14);
  });

  it('пустой набор отклоняется, а не выключает обход молча', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/v1/admin/hh-crawl-filter',
      headers,
      payload: { roleIds: [], searchPeriodDays: 30 },
    });

    expect(response.statusCode).toBe(422);
  });

  it('срок сверх того, что отдаёт площадка, отклоняется', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/v1/admin/hh-crawl-filter',
      headers,
      payload: { roleIds: ['96'], searchPeriodDays: 365 },
    });

    expect(response.statusCode).toBe(422);
  });

  it('несуществующая роль не сохраняется молча — она названа отдельно', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/v1/admin/hh-crawl-filter',
      headers,
      payload: { roleIds: ['96', 'выдуманная'], searchPeriodDays: 30 },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().data.selectedRoleIds).toEqual(['96']);
    expect(response.json().data.ignoredRoleIds).toEqual(['выдуманная']);
  });
});

describe('глубокий обход по требованию', () => {
  it('закрыт от неадминистратора', async () => {
    const app = await createApp();
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/hh-crawl-filter/deep-sweep',
    });

    expect(response.statusCode).toBe(401);
  });

  it('снимает отметку, чтобы следующий проход был глубоким', async () => {
    const app = await createApp();
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/hh-crawl-filter/deep-sweep',
      headers,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().data.lastFullSweepAt).toBeNull();
  });
});

describe('закрытый маршрут не выполняет действие, даже когда ответ уже 401/403', () => {
  const attempts = [
    { who: 'без входа', headers: {} },
    { who: 'обычным пользователем', headers: { authorization: 'Bearer candidate-session' } },
  ];

  for (const attempt of attempts) {
    it(`запись фильтра ${attempt.who}: отказ и настройки не изменились`, async () => {
      const settings = createHhCrawlSettings({ databasePath: ':memory:' });
      const before = settings.read();
      const app = await createApp(settings);
      const response = await app.inject({
        method: 'PUT',
        url: '/api/v1/admin/hh-crawl-filter',
        headers: attempt.headers,
        payload: { roleIds: ['96'], searchPeriodDays: 7 },
      });

      expect([401, 403]).toContain(response.statusCode);
      expect(settings.read()).toEqual(before);
    });

    it(`глубокий обход ${attempt.who}: отказ и отметка не снята`, async () => {
      const settings = createHhCrawlSettings({ databasePath: ':memory:' });
      const before = settings.read();
      const app = await createApp(settings);
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/admin/hh-crawl-filter/deep-sweep',
        headers: attempt.headers,
      });

      expect([401, 403]).toContain(response.statusCode);
      expect(settings.read()).toEqual(before);
    });
  }
});
