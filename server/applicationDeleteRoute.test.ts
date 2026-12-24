import { describe, expect, it } from 'vitest';
import { buildApp } from './app';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';
import { apps, config, noSessions, stores, successProvider } from './appTestHarness';

/** B943: кандидат удаляет отклик, внесённый вручную, вместе с историей. */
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
  return {
    app,
    owner: { authorization: `Bearer ${owner.accessToken}`, origin: 'http://localhost:3000' },
    stranger: { authorization: `Bearer ${stranger.accessToken}`, origin: 'http://localhost:3000' },
  };
}

const URL = '/api/v1/candidate/applications';
type App = Awaited<ReturnType<typeof buildApp>>;
type Headers = { authorization: string; origin: string };

async function create(app: App, headers: Headers, payload: Record<string, unknown>) {
  const response = await app.inject({ method: 'POST', url: URL, headers, payload });
  return response.json().data.id as string;
}

const manualOffer = {
  manualVacancy: { title: 'Product Manager', company: 'Snowflake', source: 'other' },
  stage: 'offer',
};

async function ids(app: App, headers: Headers) {
  const response = await app.inject({ method: 'GET', url: URL, headers });
  return (response.json().data as Array<{ id: string }>).map((row) => row.id);
}

describe('DELETE /applications/:id (B943)', () => {
  it('удаляет ручную запись с историей: этап в воронке больше не считается', async () => {
    const { app, owner } = await createApp();
    const id = await create(app, owner, manualOffer);

    const response = await app.inject({ method: 'DELETE', url: `${URL}/${id}`, headers: owner });

    expect(response.statusCode).toBe(204);
    expect(await ids(app, owner)).toEqual([]);
    const funnel = await app.inject({ method: 'GET', url: `${URL}/funnel`, headers: owner });
    expect(funnel.json().data.offer).toBe(0);
  });

  it('удаляет и ручную запись, убранную в архив, вместе с интервью', async () => {
    const { app, owner } = await createApp();
    const id = await create(app, owner, { ...manualOffer, stage: 'interview' });
    await app.inject({
      method: 'POST',
      url: `${URL}/${id}/interviews`,
      headers: owner,
      payload: { round: 1, scheduledAt: '2027-01-12T11:00:00.000Z', format: 'video' },
    });
    await app.inject({
      method: 'PATCH',
      url: `${URL}/${id}`,
      headers: owner,
      payload: { stage: 'archived', expectedVersion: 1 },
    });

    const response = await app.inject({ method: 'DELETE', url: `${URL}/${id}`, headers: owner });

    expect(response.statusCode).toBe(204);
    expect(await ids(app, owner)).toEqual([]);
  });

  it('чужой отклик не удаляется', async () => {
    const { app, owner, stranger } = await createApp();
    const id = await create(app, owner, manualOffer);

    const response = await app.inject({ method: 'DELETE', url: `${URL}/${id}`, headers: stranger });

    expect(response.statusCode).toBe(404);
    expect(await ids(app, owner)).toEqual([id]);
  });

  it('отклик из подбора не удаляется', async () => {
    const { app, owner } = await createApp();
    const id = await create(app, owner, {
      clusterId: 'cluster-1',
      manualVacancy: { title: 'Аналитик', company: 'FinCloud', url: 'https://example.test/1', source: 'src-remotive' },
      stage: 'applied',
    });

    const response = await app.inject({ method: 'DELETE', url: `${URL}/${id}`, headers: owner });

    expect(response.statusCode).toBe(409);
    expect(await ids(app, owner)).toEqual([id]);
  });

  it('без своего origin запрос отклоняется', async () => {
    const { app, owner } = await createApp();
    const id = await create(app, owner, manualOffer);

    const response = await app.inject({
      method: 'DELETE',
      url: `${URL}/${id}`,
      headers: { authorization: owner.authorization, origin: 'https://evil.example' },
    });

    expect(response.statusCode).toBe(403);
    expect(await ids(app, owner)).toEqual([id]);
  });
});
