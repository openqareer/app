import { describe, expect, it } from 'vitest';
import { seedResume, setup } from '../testHelpers/letterApprovalHarness';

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
  return { bullets, isOutdated, correct, addLines };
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
});
