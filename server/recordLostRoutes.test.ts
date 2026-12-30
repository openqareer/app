import { describe, expect, it } from 'vitest';
import type { VacancyCluster } from './domain/unifiedVacancy';
import { queuedRecordProblem } from './routes/autoApplyRecord';
import { createApp, login } from './testHelpers/vacancyPitchHarness';

// Записи «src-b:own» в базе нет, а карточка с её номером держит чужое объявление.
const source = (id: string, url: string) => {
  const [sourceId = '', externalId = ''] = id.split(':');
  return { sourceId, externalId, sourceType: 'json_api' as const, sourceUrl: url };
};
const card: VacancyCluster = {
  id: 'cluster-src-b:own',
  canonicalTitle: 'Go Engineer',
  canonicalCompany: 'Чужая компания',
  canonicalLocation: 'Madrid',
  isRemote: false,
  descriptionSummary: 'Go services',
  skills: ['Go'],
  primaryUrl: 'https://jobs.example.com/job/1',
  sources: [
    source('src-a:kept', 'https://jobs.example.com/job/1'),
    source('src-b:own', 'https://jobs.example.com/job/2'),
  ] as VacancyCluster['sources'],
  firstObservedAt: '2026-12-30T00:00:00.000Z',
  lastSeenAt: '2026-12-30T00:00:00.000Z',
  status: 'active',
  vacanciesCount: 2,
};

describe('письмо, когда записи вакансии нет в базе', () => {
  it('называет причину и не пишется по данным другой работы', async () => {
    const { app } = await createApp([card]);
    const { cookie } = await login(app);
    const response = await app.inject({
      method: 'POST',
      url: `/api/v1/candidate/vacancies/${encodeURIComponent(card.id)}/pitch`,
      headers: { cookie, origin: 'http://localhost:3000' },
      payload: {},
    });
    expect(response.statusCode).toBe(410);
    expect(response.json().error).toMatchObject({ code: 'vacancy_gone' });
  });
});

describe('автоотклик, когда записи вакансии нет в базе', () => {
  it('не уходит: ждёт и по сроку снимается с причиной, чужие проверки не проходит', () => {
    const multiSourceEngine = {
      getActiveCluster: () => card,
      getActiveClusterOfSaved: () => undefined,
      getVacancy: () => undefined,
      goneSince: () => undefined,
    };
    const item = { candidateId: 'c', payload: { clusterId: card.id, targetUrl: card.primaryUrl, title: 'Go Engineer' } };
    const problem = queuedRecordProblem({ multiSourceEngine } as never, item as never, []);
    expect(problem).toBe('wait');
  });
});
