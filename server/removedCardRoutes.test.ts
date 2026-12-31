import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancyCluster } from './domain/unifiedVacancy';
import { LETTER } from './testHelpers/letterApprovalHarness';
import { createApp, login } from './testHelpers/vacancyPitchHarness';

/**
 * B911: снятая по самой вакансии карточка удаляется сразу. Сохранённая и отклик в работе должны
 * открываться дальше: с пометкой «снята», с письмом, а не «не найдено».
 */
const SOURCE = 'src-hh-search';
const RECORD = `${SOURCE}:139180469`;
const CARD = `cluster-${RECORD}`;
const AT = '2026-12-31T10:00:00.000Z';
const URL = 'https://hh.ru/vacancy/139180469';

const vacancy = {
  id: RECORD,
  fingerprint: RECORD,
  title: 'Директор по данным',
  company: 'Ромашка',
  description: 'Строим платформу данных',
  requiredSkills: ['SQL'],
  isRemote: true,
  url: URL,
  publishedAt: AT,
  status: 'active',
  provenance: { sourceType: 'json_api', sourceId: SOURCE, sourceUrl: URL, observedAt: AT },
} as UnifiedVacancy;

const card = {
  id: CARD,
  canonicalTitle: vacancy.title,
  canonicalCompany: vacancy.company,
  isRemote: true,
  descriptionSummary: vacancy.description,
  skills: ['SQL'],
  primaryUrl: URL,
  sources: [{ sourceId: SOURCE, externalId: '139180469', sourceType: 'json_api', sourceUrl: URL }],
  firstObservedAt: AT,
  lastSeenAt: AT,
  status: 'active',
  vacanciesCount: 1,
} as unknown as VacancyCluster;

describe('B911: карточку удалили, а у кандидата она сохранена и в работе', () => {
  it('отклик и письмо на месте, вакансия помечена снятой, не «не найдено»', async () => {
    const { app, poolStore } = await createApp([card], { persisted: true });
    poolStore.mergeSourceSlice(SOURCE, [vacancy]);
    const { cookie } = await login(app);
    const headers = { cookie, origin: 'http://localhost:3000' };
    const path = (tail: string) =>
      `/api/v1/candidate/vacancies/${encodeURIComponent(CARD)}/${tail}`;
    const get = (url: string) => app.inject({ method: 'GET', url, headers });
    const post = (url: string, payload: Record<string, unknown>) =>
      app.inject({ method: 'POST', url, headers, payload });

    expect((await post(path('letter-approvals'), LETTER)).statusCode).toBe(200);
    const saved = await post('/api/v1/candidate/vacancy-applications', {
      clusterId: CARD,
      status: 'applied',
      vacancy: { title: vacancy.title, company: vacancy.company, url: URL, source: SOURCE },
    });
    expect(saved.statusCode).toBeLessThan(300);
    const before = (await get(path('letter-approvals/latest'))).json().data;

    const trackerBefore = (await get('/api/v1/candidate/applications')).json().data;

    // Как после уборки обслуживания: запись снята, карточки нет.
    poolStore.markExpired([RECORD], AT);
    poolStore.deleteCluster(CARD);

    const states = await post('/api/v1/candidate/saved-vacancy-states', {
      items: [{ clusterId: CARD, url: URL }],
    });
    expect(states.json().data[CARD]).toMatchObject({ closed: true });
    const applications = await get('/api/v1/candidate/vacancy-applications');
    expect(JSON.stringify(applications.json().data)).toContain(vacancy.title);
    const detail = await get(path('detail'));
    expect(detail.statusCode).toBe(410);
    expect(detail.json().error.code).toBe('vacancy_gone');
    const letter = await get(path('letter-approvals/latest'));
    expect(letter.statusCode).toBe(200);
    expect(letter.json().data).toEqual(before);
    const tracker = await get('/api/v1/candidate/applications');
    expect(tracker.json().data).toEqual(trackerBefore);
    expect(JSON.stringify(trackerBefore)).toContain(vacancy.title);
  });
});
