import { describe, expect, it } from 'vitest';
import type { ResumeDraft } from '../domain/resumeDraft';
import type { ResumeEditsState } from '../../shared/resumeVacancyEdits';
import { seedResume, setup } from '../testHelpers/letterApprovalHarness';

const EDITS = '/api/v1/candidate/vacancies/cluster-99/resume-edits';
const LINES = [
  'Сократила время выпуска на 40%',
  'Вела планирование с командами',
  'Перевела сервисы на Kubernetes',
];

/** Отклик с одобренным резюме; дальше тест правит профиль или решения по резюме. */
async function approved() {
  const h = await setup();
  seedResume(h.candidates, h.candidateId, 'Head of Platform', LINES);
  const change = (edit: (draft: ResumeDraft) => ResumeDraft) => {
    const { draft } = h.candidates.getSnapshot(h.candidateId).resume!;
    h.candidates.saveResumeDraft(h.candidateId, edit(draft), []);
  };
  change((draft) => ({
    ...draft,
    candidate: {
      ...draft.candidate,
      about: 'Строю платформы.',
      contact: { email: 'mila@example.com', location: 'Тула' },
    } as ResumeDraft['candidate'],
    experience: draft.experience.map((item) => ({ ...item, location: 'Рязань' })),
  }));
  const { resume } = (await h.approve()).json().data;
  const built = async () => (await h.prepareResume()).json().data.versionId as string;
  const decide = async (decision: Record<string, string>) =>
    expect((await h.call('PUT', EDITS, decision)).statusCode).toBe(200);
  const state = async () => (await h.call('GET', EDITS)).json().data as ResumeEditsState;
  expect(await built()).toBe(resume.versionId);
  return { ...h, change, built, decide, state, versionId: resume.versionId as string };
}

type Edit = (draft: ResumeDraft) => ResumeDraft;
const person = (patch: object): Edit => (draft) => ({
  ...draft,
  candidate: { ...draft.candidate, ...patch } as ResumeDraft['candidate'],
});
const place = (patch: object): Edit => (draft) => ({
  ...draft,
  experience: draft.experience.map((item) => ({ ...item, ...patch })),
});

describe('B990: одобрение держится, пока не изменилось напечатанное', () => {
  it.each<[string, Edit]>([
    ['город проживания', person({ contact: { email: 'mila@example.com', location: 'Казань' } })],
    [
      'новый навык',
      (draft) => ({ ...draft, skills: [...(draft.skills ?? []), { id: 's-9', name: 'Логистика' }] }),
    ],
  ])('правка того, чего в резюме нет, нового одобрения не просит: %s', async (_name, edit) => {
    const h = await approved();
    const before = h.candidates.getResumeVersion(h.candidateId, h.versionId);
    h.change(edit);
    expect(await h.built()).toBe(h.versionId);
    expect(h.candidates.getResumeVersion(h.candidateId, h.versionId)).toEqual(before);
  });

  it.each<[string, Edit]>([
    ['имя', person({ fullName: 'Мила Новая' })],
    ['почта', person({ contact: { email: 'new@example.com', location: 'Тула' } })],
    ['«О себе»', person({ about: 'Веду разработку.' })],
    ['должность', place({ title: 'Head of Engineering' })],
    ['город места работы', place({ location: undefined })],
    ['дата', place({ startDate: '2020-03' })],
    ['убранный пункт', (draft) => place({ bulletMemoryIds: draft.experience[0]!.bulletMemoryIds.slice(1) })(draft)],
  ])('правка напечатанного просит нового одобрения: %s', async (_name, edit) => {
    const h = await approved();
    h.change(edit);
    expect(await h.built()).not.toBe(h.versionId);
  });

  it('состав, который изменил сам кандидат, просит одобрения; возврат к прежнему — нет', async () => {
    const h = await approved();
    h.change(person({ contact: { email: 'mila@example.com', location: 'Казань' } }));
    const { id } = (await h.state()).composition!.included.find(({ section }) => section === 'experience')!;
    await h.decide({ action: 'remove', id });
    expect(await h.built()).not.toBe(h.versionId);
    await h.decide({ action: 'reset' });
    expect(await h.built()).toBe(h.versionId);
  });

  it('черновик, собранный при других решениях, одобряется с нынешними', async () => {
    const h = await approved();
    h.change(person({ about: 'Веду разработку.' }));
    const draft = await h.built();
    const { id } = (await h.state()).composition!.included.find(({ section }) => section === 'experience')!;
    await h.decide({ action: 'remove', id });
    await h.decide({ action: 'return', id });
    expect(await h.built()).toBe(draft);
    await h.approve({ shownResumeVersionId: draft });
    h.change(person({ about: 'Веду разработку.', contact: { email: 'mila@example.com', location: 'Казань' } }));
    expect(await h.built()).toBe(draft);
  });

  it('новый пункт профиля в одобренное резюме сам не попадает', async () => {
    const h = await approved();
    const memoryId = 'import:test:new';
    h.candidates.importResumeEvidence(h.candidateId, {
      sourceLabel: 'synthetic',
      entries: [{ memoryId, domain: 'outcome', statement: 'Снизила расходы на 15%' }],
    } as never);
    h.candidates.reviewMemories(h.candidateId, [memoryId], 'confirm');
    h.change((draft) => place({ bulletMemoryIds: [...draft.experience[0]!.bulletMemoryIds, memoryId] })(draft));
    expect(await h.built()).toBe(h.versionId);
    const { included, left } = (await h.state()).composition!;
    expect(included.map(({ text }) => text)).not.toContain('Снизила расходы на 15%');
    expect(left.map(({ text }) => text)).toContain('Снизила расходы на 15%');
  });
});
