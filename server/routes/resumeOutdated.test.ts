import { describe, expect, it } from 'vitest';
import { NO_EDIT_CHOICES } from '../../shared/resumeVacancyEdits';
import { letterMarks } from './letterApprovalRead';
import { removeVacancy, seedResume, setup } from '../testHelpers/letterApprovalHarness';

const LINE = 'Перевела платформу на Kubernetes за 2024 год';
const translate = async ({ bullets }: { bullets: ReadonlyArray<{ key: string; text: string }> }) => ({
  bullets: bullets.map(({ key, text }) => ({
    key,
    text: `The platform was moved to Kubernetes${text.includes('2024') ? ' in 2024' : ''}`,
  })),
});

async function approved(vacancy: object = {}) {
  const h = await setup(undefined, {
    vacancy,
    experienceFactRewriter: { translate, rewrite: async () => null } as never,
  });
  seedResume(h.candidates, h.candidateId, 'Head of Platform', [LINE, 'Вела команду платформы']);
  const seeded = h.candidates.getSnapshot(h.candidateId).resume!.draft;
  h.candidates.saveResumeDraft(
    h.candidateId,
    { ...seeded, candidate: { ...seeded.candidate, about: 'Строю платформы\nРазвиваю команды' } },
    [],
  );
  const { resume } = (await h.approve()).json().data;
  const bullets = h.candidates
    .getResumeVersion(h.candidateId, resume.versionId)
    ?.snapshot.document.experience.flatMap((place) => place.bullets.map(({ value }) => value));
  const isOutdated = async () => (await h.readApproval()).json().data.approval.resumeOutdated === true;
  // Список «Откликов» отмечает те же отклики, что и экран.
  const listed = () =>
    letterMarks(
      { candidateStore: h.candidates, multiSourceEngine: h.engine, config: { dataEncryptionKey: Buffer.alloc(32) }, resumeEdits: { read: () => NO_EDIT_CHOICES } } as never,
      h.candidateId,
      h.candidates.listApplications(h.candidateId),
    ).outdatedResumeIds;
  const { applicationId } = (await h.readApproval()).json().data.approval;
  const correct = () =>
    h.candidates.changeMemory(h.candidateId, 'import:test:bullet-0', {
      action: 'correct',
      statement: 'Перевела платформу на Kubernetes за 2023 год',
    });
  const addLines = (count: number) => {
    const { draft } = h.candidates.getSnapshot(h.candidateId).resume!;
    const ids = Array.from({ length: count }, (_, index) => `new-${index}`);
    ids.forEach((id, index) => h.candidates.addManualExperienceFact(h.candidateId, id, `Запустила сервис номер ${index}`));
    const [place] = draft.experience;
    const experience = [{ ...place!, bulletMemoryIds: [...place!.bulletMemoryIds, ...ids] }];
    h.candidates.saveResumeDraft(h.candidateId, { ...draft, experience }, []);
  };
  const markSent = () => h.candidates.patchApplication(h.candidateId, applicationId, { stage: 'applied', expectedVersion: h.candidates.getApplication(h.candidateId, applicationId)!.version });
  return { bullets, isOutdated, listed, applicationId, correct, addLines, markSent, vacancy: h.vacancy, removeVacancy: () => removeVacancy(h.engine) };
}

describe('B955: одобренное резюме и профиль', () => {
  it.each([
    ['на языке профиля', {}, LINE],
    [
      'переведённое на язык вакансии',
      { descriptionSummary: 'Platform engineering with Node.js and Kubernetes' },
      'The platform was moved to Kubernetes in 2024',
    ],
  ])('%s: новые строки его не портят, исправленная — да', async (_name, vacancy, line) => {
    const h = await approved(vacancy);
    expect(h.bullets).toContain(line);
    expect(await h.isOutdated()).toBe(false);
    h.addLines(8);
    expect(await h.isOutdated()).toBe(false);
    h.correct();
    expect(await h.isOutdated()).toBe(true);
  });

  it('список называет отклик с устаревшим резюме, пока он не отправлен', async () => {
    const h = await approved();
    h.addLines(8);
    expect(h.listed()).toEqual([]);
    h.correct();
    expect(h.listed()).toEqual([h.applicationId]);
    h.markSent();
    expect(h.listed()).toEqual([]);
  });

  it('на hh.ru и без вакансии новое резюме не одобрить: список молчит', async () => {
    const onHh = await approved();
    onHh.correct();
    Object.assign(onHh.vacancy, { primaryUrl: 'https://hh.ru/vacancy/123456789' });
    expect(onHh.listed()).toEqual([]);
    const gone = await approved();
    gone.correct();
    gone.removeVacancy();
    expect(gone.listed()).toEqual([]);
  });
});
