import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { EMPTY_RESUME_DRAFT } from './domain/resumeDraft';
import type { VacancyCluster } from './domain/unifiedVacancy';
import { createApp, login } from './testHelpers/vacancyPitchHarness';

const cluster: VacancyCluster = {
  id: 'cluster-free-0',
  canonicalTitle: 'Senior Platform Engineer',
  canonicalCompany: 'Synthetic company',
  canonicalLocation: 'Remote',
  isRemote: true,
  descriptionSummary: 'Requirements\n- TypeScript required',
  skills: [],
  primaryUrl: 'https://example.test/jobs/free-0',
  sources: [],
  firstObservedAt: new Date(Date.now() - 86_400_000).toISOString(),
  lastSeenAt: new Date(Date.now() - 86_400_000).toISOString(),
  status: 'active',
  vacanciesCount: 1,
};

type ListedRow = { readonly explanation: { readonly fitView: unknown } };

async function listedViews(prepare: (database: DatabaseSync) => void) {
  const harness = await createApp([], { billingEnforcement: true });
  harness.poolStore.replaceSourceSlice('test-source', [
    {
      id: cluster.id,
      fingerprint: cluster.id,
      title: cluster.canonicalTitle,
      company: cluster.canonicalCompany,
      location: cluster.canonicalLocation,
      isRemote: cluster.isRemote,
      description: cluster.descriptionSummary,
      requiredSkills: cluster.skills,
      url: cluster.primaryUrl,
      provenance: {
        sourceId: 'test-source',
        sourceType: 'rss',
        sourceUrl: cluster.primaryUrl,
        observedAt: cluster.firstObservedAt,
      },
      publishedAt: cluster.firstObservedAt,
      status: 'active',
    },
  ]);
  const database = new DatabaseSync(harness.databasePath);
  database.exec('UPDATE users SET is_test = 0');
  prepare(database);
  database.close();
  const { cookie } = await login(harness.app);
  const candidateId = String(
    (
      await harness.app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { cookie } })
    ).json().data.candidateId,
  );
  harness.candidates.saveResumeDraft(
    candidateId,
    { ...EMPTY_RESUME_DRAFT, targetRole: cluster.canonicalTitle },
    [],
  );
  harness.candidates.saveCandidateWorkspace(candidateId, {
    resumeText: 'Senior Platform Engineer, seven years with TypeScript.',
    resumeSource: 'text',
    targetDirection: cluster.canonicalTitle,
    regions: [],
    currentSituation: '',
    constraints: '',
    urgency: 'active',
  });
  const response = await harness.app.inject({
    method: 'GET',
    url: '/api/v1/candidate/matched-vacancies',
    headers: { cookie },
  });
  await harness.app.close();
  return { status: response.statusCode, body: response.json() };
}

describe('B877: строка списка без процента говорит правду', () => {
  it('Free: фоном не считаем, строка помечена «при открытии»', async () => {
    const { status, body } = await listedViews(() => undefined);
    expect(status).toBe(200);
    expect(body.data.map((row: ListedRow) => row.explanation.fitView)).toEqual([
      expect.objectContaining({ state: 'not_requested', onOpen: true }),
    ]);
  });
});

describe('B877: без тарифных ограничений фон считает, строка не просит открыть', () => {
  it('безлимитный аккаунт не получает пометку', async () => {
    const { body } = await listedViews((database) => {
      database.exec('UPDATE users SET is_test = 1');
    });
    expect(body.data[0].explanation.fitView.onOpen).toBeUndefined();
  });
});
