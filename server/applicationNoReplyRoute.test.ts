import { describe, expect, it } from 'vitest';
import { buildApp } from './app';
import { apps, config, noSessions, stores, successProvider } from './appTestHarness';
import { SqliteCandidateStore } from './data/sqliteCandidateStore';

const ORIGIN = { origin: 'http://localhost:3000' };
const APPLICATIONS_URL = '/api/v1/candidate/applications';
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

async function setup(silentArchive: boolean) {
  const store = new SqliteCandidateStore({
    databasePath: ':memory:',
    encryptionKey: config.dataEncryptionKey,
  });
  const candidate = store.createCandidate({ dataClass: 'synthetic', locale: 'ru-RU' });
  const app = await buildApp({
    config: { ...config, silentArchive },
    coachProvider: successProvider,
    candidateStore: store,
    authService: noSessions,
    serveStatic: false,
  });
  apps.push(app);
  stores.push(store);
  const headers = { authorization: `Bearer ${candidate.accessToken}`, ...ORIGIN };
  const sent = (days: number, url = `https://hh.ru/vacancy/${days}`) =>
    store.createApplication(candidate.id, {
      clusterId: `cluster-${days}`,
      stage: 'applied',
      occurredAt: daysAgo(days),
      manualVacancy: { title: 'Аналитик', company: 'FinCloud', url, source: 'src-hh' },
    });
  const list = async () =>
    (await app.inject({ method: 'GET', url: APPLICATIONS_URL, headers })).json().data as {
      id: string;
      stage: string;
      followUp: { urgency: string } | null;
    }[];
  return { app, store, candidateId: candidate.id, headers, sent, list };
}

describe('B942: an application nobody answered', () => {
  it('stays where it is while the archive is switched off, marked unanswered', async () => {
    const { sent, list } = await setup(false);
    const old = sent(85);
    expect(await list()).toMatchObject([
      { id: old.id, stage: 'applied', followUp: { urgency: 'stale' } },
    ]);
  });

  it('asks for no reminder when there is nobody to write to', async () => {
    const { sent, list } = await setup(false);
    sent(6);
    expect(await list()).toMatchObject([{ followUp: { urgency: 'passed' } }]);
  });

  it('goes to the archive from day 30, and the company’s answer brings it back', async () => {
    const { app, store, candidateId, headers, sent, list } = await setup(true);
    const old = sent(31);
    const recent = sent(29);
    const rows = await list();
    expect(rows.find((row) => row.id === old.id)?.stage).toBe('archived');
    expect(rows.find((row) => row.id === recent.id)?.stage).toBe('applied');
    expect(store.getApplication(candidateId, old.id)).toMatchObject({
      archiveReason: 'stale',
      archivePreviousStage: 'applied',
    });
    expect(store.countSystemClosuresSince(candidateId, daysAgo(1))).toBe(0);

    const answered = await app.inject({
      method: 'PUT',
      url: `${APPLICATIONS_URL}/${old.id}/hh-state`,
      headers,
      payload: { lastState: 'INVITATION' },
    });
    expect(answered.json().data).toMatchObject({ stage: 'responded', archiveReason: null });
  });
});
