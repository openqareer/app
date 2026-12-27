import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as SheetVolume from '../domain/resumeSheetVolume';
import { seedResume, setup } from '../testHelpers/letterApprovalHarness';

const release = vi.hoisted(() => ({ old: false }));
/** `old` — выпуск до B964: новых версий по новому отбору ещё нет. */
vi.mock('../domain/resumeSheetVolume', async (original) => {
  const real = await original<typeof SheetVolume>();
  const fitVacancyResume: typeof real.fitVacancyResume = (slice, relevance, now, rule) =>
    real.fitVacancyResume(
      slice,
      relevance,
      now,
      rule ?? (release.old ? real.RECENT_FIRST : undefined),
    );
  return { ...real, fitVacancyResume };
});

const LINES = [0, 0, 0, 6, 6, 6, 6].flatMap((strong, place) =>
  Array.from({ length: 6 }, (_, index) =>
    index < strong
      ? `Сократила время поставки на ${20 + place * 5 + index}% во всей сервисной организации, перестроив планирование, поддержку и выпуск вместе с руководителями направлений, партнёрами и подрядчиками во всех регионах присутствия компании ${place}-${index}`
      : `Вела регулярное планирование с руководителями направлений, описала процессы и поддерживала документацию для партнёров и внутренних пользователей ${place}-${index}`,
  ),
);

async function profile() {
  const h = await setup();
  seedResume(h.candidates, h.candidateId, 'Head of Platform', LINES);
  const { draft } = h.candidates.getSnapshot(h.candidateId).resume!;
  const [first] = draft.experience;
  // Три последних места без результатов, у четырёх прежних с результатами все пункты: на два листа они не входят.
  const experience = Array.from({ length: 7 }, (_, order) => ({
    ...first!,
    id: `exp-${order}`,
    employer: `Компания ${order}`,
    current: order === 0,
    startDate: `${2024 - order * 2}-01`,
    ...(order > 0 ? { endDate: `${2025 - order * 2}-12` } : {}),
    bulletMemoryIds: first!.bulletMemoryIds.slice(order * 6, order * 6 + 6),
  }));
  const save = (about: string) => {
    const { draft: current } = h.candidates.getSnapshot(h.candidateId).resume!;
    const candidate = { ...current.candidate, about };
    h.candidates.saveResumeDraft(h.candidateId, { ...current, candidate, experience }, []);
  };
  save('Строю платформы и развиваю команды. '.repeat(12));
  const built = async () => (await h.prepareResume()).json().data.versionId as string;
  return { ...h, save, built };
}

describe('B964: новый отбор и уже одобренные резюме', () => {
  beforeEach(() => {
    release.old = false;
  });

  it('одобренное до выпуска остаётся тем же и не просит нового одобрения', async () => {
    const h = await profile();
    release.old = true;
    const { resume } = (await h.approve()).json().data;
    release.old = false;
    expect(await h.built()).toBe(resume.versionId);
    expect((await h.readApproval()).json().data.approval.resumeOutdated).toBeUndefined();
    h.save('Теперь веду всю разработку. '.repeat(12));
    expect(await h.built()).not.toBe(resume.versionId);
  });

  it('неодобренное собирается уже по новому отбору', async () => {
    const h = await profile();
    release.old = true;
    const before = await h.built();
    release.old = false;
    expect(await h.built()).not.toBe(before);
  });
});
