import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as SheetVolume from '../domain/resumeSheetVolume';
import { seedResume, setup } from '../testHelpers/letterApprovalHarness';

const fitted = vi.hoisted(() => ({ times: 0 }));
vi.mock('../domain/resumeSheetVolume', async (original) => {
  const real = await original<typeof SheetVolume>();
  const fitVacancyResume: typeof real.fitVacancyResume = (...args) => {
    fitted.times += 1;
    return real.fitVacancyResume(...args);
  };
  return { ...real, fitVacancyResume };
});

const EDITS = '/api/v1/candidate/vacancies/cluster-99/resume-edits';
const LINES = ['Сократила время выпуска на 40%', 'Вела планирование с командами', 'Перевела сервисы на Kubernetes'];

async function opened() {
  const h = await setup();
  seedResume(h.candidates, h.candidateId, 'Head of Platform', LINES);
  const open = async () => (await h.prepareResume()).json().data.versionId as string;
  const state = async () => (await h.call('GET', EDITS)).json().data;
  const rename = (fullName: string) => {
    const { draft } = h.candidates.getSnapshot(h.candidateId).resume!;
    h.candidates.saveResumeDraft(h.candidateId, { ...draft, candidate: { ...draft.candidate, fullName } }, []);
  };
  return { ...h, open, state, rename };
}

describe('B989: то же резюме второй раз не собирается', () => {
  beforeEach(() => {
    fitted.times = 0;
  });

  it('повторное открытие берёт записанный черновик, и лист остаётся тем же', async () => {
    const h = await opened();
    const before = await h.state();
    const id = await h.open();
    const built = fitted.times;
    expect(await h.open()).toBe(id);
    expect(await h.state()).toEqual(before);
    expect(fitted.times).toBe(built);
  });

  it('правка профиля собирает новое резюме, возврат к прежнему — прежнее', async () => {
    const h = await opened();
    const id = await h.open();
    h.rename('Мила Новая');
    const next = await h.open();
    expect(next).not.toBe(id);
    expect(h.candidates.getResumeVersion(h.candidateId, next)?.snapshot.document.contact.fullName).toBe('Мила Новая');
    h.rename('Мила Пример');
    expect(await h.open()).toBe(id);
  });

  it('решение кандидата собирает новое резюме', async () => {
    const h = await opened();
    const id = await h.open();
    const { composition } = await h.state();
    const own = composition.included.find(({ section }: { section: string }) => section === 'experience');
    expect((await h.call('PUT', EDITS, { action: 'remove', id: own.id })).statusCode).toBe(200);
    expect(await h.open()).not.toBe(id);
  });

  it('черновик, который поправили руками, на экране состава не подменяет сборку', async () => {
    const h = await opened();
    const before = await h.state();
    const id = await h.open();
    const { revision, sourceMasterRevision, id: _id, createdAt: _c, updatedAt: _u, ...content } = h.candidates.getResumeVersion(h.candidateId, id)!;
    const document = { ...content.snapshot.document, about: 'Правка руками' };
    h.candidates.updateResumeVersion(h.candidateId, id, revision, sourceMasterRevision, { ...content, snapshot: { ...content.snapshot, document } });
    expect(await h.state()).toEqual(before);
    expect(await h.open()).toBe(id);
  });

  it('одобренное резюме возвращается и после повторных открытий', async () => {
    const h = await opened();
    const id = await h.open();
    await h.open();
    await h.approve({ shownResumeVersionId: id });
    expect(await h.open()).toBe(id);
    expect(h.candidates.getResumeVersion(h.candidateId, id)?.status).toBe('approved');
  });
});
