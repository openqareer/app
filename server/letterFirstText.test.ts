import { describe, expect, it } from 'vitest';
import { EMPTY_RESUME_DRAFT } from './domain/resumeDraft';
import type { VacancyCluster } from './domain/unifiedVacancy';
import type { CoverLetterWriter } from './providers/coverLetterWriter';
import { cluster, seedResume } from './testHelpers/letterApprovalHarness';
import { createApp, login } from './testHelpers/vacancyPitchHarness';

/** B869 п.4: неодобренное письмо не меняется само при каждом открытии экрана отклика. */
const FACT = 'CSAT вырос с 23% до 68%';
const BULLET = 'import:test:bullet-0';
const TEXTS = ['первый', 'второй', 'третий', 'четвёртый'];

async function stand(withNumber = false, resumeGoes = false) {
  let calls = 0;
  const writer: CoverLetterWriter = {
    writeCoverLetter: async () => {
      const number = withNumber && calls === 0 ? ' Повысил CSAT с 23% до 68%.' : '';
      const body = `Добрый день. Готов обсудить платформу, это ${TEXTS[calls]} вариант.${number}${resumeGoes && calls > 0 ? '' : ' Резюме приложено.'}`;
      calls += 1;
      return { body, stage: 'openai:gpt-test' };
    },
  };
  const { app, candidates, multiSourceEngine } = await createApp([cluster], {
    coverLetterWriter: writer,
  });
  const made = { app, candidates, multiSourceEngine, ...(await login(app)) };
  seedResume(made.candidates, made.candidateId, 'Head of Platform', [FACT]);
  const open = async (payload: Record<string, unknown> = {}) => {
    const response = await made.app.inject({
      method: 'POST',
      url: '/api/v1/candidate/vacancies/cluster-99/pitch',
      headers: { cookie: made.cookie, origin: 'http://localhost:3000' },
      payload: { tone: 'executive', ...payload },
    });
    expect(response.statusCode).toBe(200);
    return response.json().data as {
      emailPitch: { body: string };
      candidateWorkplaces: unknown[];
      profileHash: string;
    };
  };
  return { ...made, open, calls: () => calls };
}

describe('первое готовое письмо вакансии', () => {
  it('два открытия подряд — один текст и один вызов модели', async () => {
    const { open, calls } = await stand();
    const first = await open();
    const second = await open();

    expect(second.emailPitch.body).toBe(first.emailPitch.body);
    expect(second.candidateWorkplaces).toEqual(first.candidateWorkplaces);
    expect(calls()).toBe(1);
  });

  it('новый текст — по действию кандидата, дальше открывается он', async () => {
    const { open, calls } = await stand();
    await open();
    const rebuilt = await open({ regenerate: true });
    const again = await open();

    expect(rebuilt.emailPitch.body).toContain('второй');
    expect(again.emailPitch.body).toBe(rebuilt.emailPitch.body);
    expect(calls()).toBe(2);
  });

  it('у каждого тона и языка свой сохранённый текст', async () => {
    const { open, calls } = await stand();
    const first = await open();
    const technical = await open({ tone: 'technical' });
    await open({ language: 'en' });

    expect(technical.emailPitch.body).not.toBe(first.emailPitch.body);
    expect((await open()).emailPitch.body).toBe(first.emailPitch.body);
    expect((await open({ tone: 'technical' })).emailPitch.body).toBe(technical.emailPitch.body);
    expect(calls()).toBe(3);
  });

  it('подтверждённый факт изменили — письмо собирается заново, отпечаток нынешний', async () => {
    const { open, calls, candidates, candidateId } = await stand(true);
    const first = await open();
    candidates.changeMemory(candidateId, BULLET, {
      action: 'correct',
      statement: `${FACT} за год`,
    });
    const second = await open();

    expect(second.emailPitch.body).toContain('второй');
    expect(second.profileHash).not.toBe(first.profileHash);
    expect(calls()).toBe(2);
  });

  it('имя в профиле сменилось — письмо собирается заново', async () => {
    const { open, calls, candidates, candidateId } = await stand();
    await open();
    const draft = candidates.getSnapshot(candidateId).resume!.draft;
    candidates.saveResumeDraft(
      candidateId,
      { ...draft, candidate: { ...draft.candidate, fullName: 'Алексей Примеров' } },
      [],
    );
    await open();
    await open();

    expect(calls()).toBe(2);
  });

  it('текст вакансии изменился — письмо собирается заново', async () => {
    const { open, calls, multiSourceEngine } = await stand();
    await open();
    (multiSourceEngine as unknown as { clusters: VacancyCluster[] }).clusters = [
      { ...cluster, descriptionSummary: 'Теперь нужен опыт управления платформой данных.' },
    ];

    expect((await open()).emailPitch.body).toContain('второй');
    expect(calls()).toBe(2);
  });

  it('B891: основную вакансию склейки сняли — письмо по заменившей открывается без пересборки', async () => {
    const { open, calls, multiSourceEngine } = await stand();
    const standIn = {
      id: 'src-test:2',
      fingerprint: 'f',
      title: cluster.canonicalTitle,
      company: cluster.canonicalCompany,
      description: 'Полный текст вакансии, которую работодатель всё ещё показывает.',
      requiredSkills: [],
      url: 'https://example.com/vacancies/2',
      publishedAt: '2026-09-17T00:00:00.000Z',
      status: 'active',
      provenance: {
        sourceType: 'json_api',
        sourceId: 'src-test',
        sourceUrl: 'https://example.com/vacancies/2',
        observedAt: '2026-09-17T00:00:00.000Z',
      },
    };
    const engine = multiSourceEngine as unknown as {
      clusters: VacancyCluster[];
      pool: { replaceSourceSlice(sourceId: string, vacancies: unknown[]): void };
    };
    engine.pool.replaceSourceSlice('src-test', [standIn]);
    engine.clusters = [{ ...cluster, textRecordId: standIn.id }];

    await open();
    await open();

    expect(calls()).toBe(1);
  });

  it('неподтверждённая догадка консультанта письмо не трогает', async () => {
    const { open, calls, candidates, candidateId } = await stand();
    const first = await open();
    candidates.importResumeEvidence(candidateId, {
      sourceLabel: 'test',
      entries: [{ memoryId: 'mem-guess', domain: 'skill', statement: 'Возможно, знает Kafka' }],
    } as never);

    expect((await open()).emailPitch.body).toBe(first.emailPitch.body);
    expect(calls()).toBe(1);
  });

  it('правка руками остаётся, даже когда профиль изменился и письмо собрано заново', async () => {
    const { open, app, cookie, candidates, candidateId } = await stand(true);
    await open();
    const url = '/api/v1/candidate/vacancies/cluster-99/letter-draft';
    const headers = { cookie, origin: 'http://localhost:3000' };
    const saved = await app.inject({
      method: 'PUT',
      url,
      headers,
      payload: { body: 'Моя правка письма.' },
    });
    expect(saved.statusCode, saved.body).toBe(200);
    candidates.changeMemory(candidateId, BULLET, {
      action: 'correct',
      statement: `${FACT} за год`,
    });
    await open();

    const kept = await app.inject({
      method: 'GET',
      url: '/api/v1/candidate/vacancies/cluster-99/letter-approvals/latest',
      headers,
    });
    expect(kept.json().data.draft.body).toBe('Моя правка письма.');
  });

  it('резюме убрали — письмо «резюме приложено» не отдаётся', async () => {
    const { open, candidates, candidateId } = await stand(false, true);
    const first = await open();
    candidates.saveResumeDraft(candidateId, EMPTY_RESUME_DRAFT, []);
    const second = await open();

    expect(second.emailPitch.body).not.toBe(first.emailPitch.body);
  });

  it('факт письма перестал быть верным — письмо пишется заново', async () => {
    const { open, calls, candidates, candidateId } = await stand(true);
    await open();
    candidates.changeMemory(candidateId, BULLET, {
      action: 'correct',
      statement: 'CSAT вырос с 25% до 85%',
    });

    expect((await open()).emailPitch.body).toContain('второй');
    expect(calls()).toBe(2);
  });
});
