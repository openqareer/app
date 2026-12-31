import { describe, expect, it } from 'vitest';
import type { VacancyCluster } from './domain/unifiedVacancy';
import type { CoverLetterWriter } from './providers/coverLetterWriter';
import { createApp, login } from './testHelpers/vacancyPitchHarness';

const sampleCluster: VacancyCluster = {
  id: 'cluster-99',
  canonicalTitle: 'Senior Platform Engineer',
  canonicalCompany: 'CloudScale Inc',
  canonicalLocation: 'Remote',
  isRemote: true,
  descriptionSummary: 'Разработка высоконагруженной платформы на Node.js и Kubernetes',
  skills: ['Node.js', 'TypeScript', 'Kubernetes', 'PostgreSQL'],
  primaryUrl: 'https://example.com/vacancies/99',
  sources: [],
  firstObservedAt: '2026-09-17T00:00:00.000Z',
  lastSeenAt: '2026-09-17T00:00:00.000Z',
  status: 'active',
  vacanciesCount: 1,
};

describe('POST /api/v1/candidate/vacancies/:id/pitch', () => {
  it('B1015: readyOnly отдаёт только готовое письмо и нового не заказывает', async () => {
    let written = 0;
    const writer: CoverLetterWriter = {
      writeCoverLetter: async () => {
        written += 1;
        return { body: 'Здравствуйте! Пишу по вакансии от модели.', stage: 'openai:gpt-test' };
      },
    };
    const { app, candidates } = await createApp([sampleCluster], { coverLetterWriter: writer });
    const { cookie, candidateId } = await login(app);
    candidates.importResumeEvidence(candidateId, {
      sourceLabel: 'test-import',
      entries: [{ memoryId: 'mem-1015', domain: 'skill', statement: 'Владею TypeScript, Node.js' }],
    });
    candidates.reviewMemories(candidateId, ['mem-1015'], 'confirm');
    const ask = (payload: object) =>
      app.inject({
        method: 'POST',
        url: '/api/v1/candidate/vacancies/cluster-99/pitch',
        headers: { cookie, origin: 'http://localhost:3000' },
        payload,
      });

    const before = await ask({ readyOnly: true });
    expect(before.statusCode).toBe(200);
    expect(before.json().data).toBeNull();
    expect(written).toBe(0);

    await ask({});
    const after = await ask({ readyOnly: true });
    expect(after.json().data.atsCoverLetter).toBe('Здравствуйте! Пишу по вакансии от модели.');
    expect(written).toBe(1);
  });
});
