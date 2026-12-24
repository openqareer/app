import { describe, expect, it } from 'vitest';
import { buildApp } from './app';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import { apps, config, noSessions, stores, successProvider } from './appTestHarness';

/** B942: крестик на карточке «Сегодня» и «В архив» для всех давних откликов. */
const DAY = 86_400_000;
const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();

async function createApp() {
  const candidateStore = new SqliteCandidateStore({
    databasePath: ':memory:',
    encryptionKey: config.dataEncryptionKey,
  });
  const owner = candidateStore.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  const stranger = candidateStore.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  const app = await buildApp({
    config,
    coachProvider: successProvider,
    candidateStore,
    authService: noSessions,
    serveStatic: false,
  });
  apps.push(app);
  stores.push(candidateStore);
  const headers = (token: string) => ({
    authorization: `Bearer ${token}`,
    origin: 'http://localhost:3000',
  });
  return { app, owner: headers(owner.accessToken), stranger: headers(stranger.accessToken) };
}

const URL = '/api/v1/candidate/applications';
type App = Awaited<ReturnType<typeof buildApp>>;
type Headers = { authorization: string; origin: string };

async function applied(app: App, headers: Headers, company: string, days: number) {
  const response = await app.inject({
    method: 'POST',
    url: URL,
    headers,
    payload: {
      manualVacancy: { title: 'Product Manager', company, source: 'other' },
      stage: 'applied',
      occurredAt: ago(days),
    },
  });
  return response.json().data.id as string;
}

async function stages(app: App, headers: Headers) {
  const response = await app.inject({ method: 'GET', url: URL, headers });
  const rows = response.json().data as Array<{ id: string; stage: string }>;
  return Object.fromEntries(rows.map((row) => [row.id, row.stage]));
}

describe('«В архив» для всех без ответа (B942)', () => {
  it('убирает только отклики старше двух недель и возвращает их обратно', async () => {
    const { app, owner } = await createApp();
    const old = await applied(app, owner, 'Snowflake', 40);
    const fresh = await applied(app, owner, 'Ozon', 3);

    const archived = await app.inject({ method: 'POST', url: `${URL}/silent/archive`, headers: owner });

    expect(archived.json().data.ids).toEqual([old]);
    expect(await stages(app, owner)).toEqual({ [old]: 'archived', [fresh]: 'applied' });

    const restored = await app.inject({
      method: 'POST',
      url: `${URL}/silent/restore`,
      headers: owner,
      payload: { ids: [old] },
    });
    expect(restored.json().data.ids).toEqual([old]);
    expect(await stages(app, owner)).toEqual({ [old]: 'applied', [fresh]: 'applied' });
    // Возврат из архива не обнуляет молчание: отклик снова «без ответа».
    const list = await app.inject({ method: 'GET', url: URL, headers: owner });
    const back = (list.json().data as Array<{ id: string; followUp: { urgency: string } }>).find(
      (row) => row.id === old,
    );
    expect(back?.followUp.urgency).toBe('stale');
  });

  it('чужой отклик не трогает', async () => {
    const { app, owner, stranger } = await createApp();
    const old = await applied(app, owner, 'Snowflake', 40);

    const response = await app.inject({ method: 'POST', url: `${URL}/silent/archive`, headers: stranger });

    expect(response.json().data.ids).toEqual([]);
    expect(await stages(app, owner)).toEqual({ [old]: 'applied' });
  });
});

describe('скрытие карточки «Сегодня» (B942)', () => {
  const KEY = 'interview:a1:2027-01-12';

  async function dismissed(app: App, headers: Headers) {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/candidate/today?tz=UTC',
      headers,
    });
    return response.json().data.todayDismissed as string[] | undefined;
  }

  it('хранится на сервере за этим кандидатом и снимается «Вернуть»', async () => {
    const { app, owner, stranger } = await createApp();
    const url = '/api/v1/candidate/today/dismissals';

    await app.inject({ method: 'POST', url, headers: owner, payload: { key: KEY, hidden: true } });
    expect(await dismissed(app, owner)).toEqual([KEY]);
    expect(await dismissed(app, stranger)).toBeUndefined();

    await app.inject({ method: 'POST', url, headers: owner, payload: { key: KEY, hidden: false } });
    expect(await dismissed(app, owner)).toEqual([]);
  });
});
