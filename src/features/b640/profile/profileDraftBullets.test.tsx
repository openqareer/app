// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ResumeDraft, ResumeStudioView } from '../../resume/resumeTypes';
import { mount, type Mounted } from '../kit/testDom';
import { DesktopExperience } from './DesktopExperience';
import { MobileExperience } from './ProfileMobileExperience';
import { draftStatementsOf, jobRow, statementsOf } from './profileModel';

vi.mock('../shell/Link', () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => <a href={to}>{children}</a>,
}));
vi.mock('./DesktopIncome', () => ({ DesktopIncome: () => null }));
vi.mock('./DesktopPlaceForm', () => ({ PlaceEdit: () => null, PlaceNew: () => null }));

const CONFIRMED = 'Вёл портфель из четырёх проектов модернизации.';
const PROPOSED = 'Сократил простой оборудования на треть.';

const draft = {
  candidate: { fullName: 'Тимофеев Денис', contact: { links: [] } },
  experience: [
    {
      id: 'e1',
      chronologyMemoryId: 'c1',
      title: 'Руководитель проектов',
      employer: 'ООО «Северная Верфь»',
      startDate: '2019-03',
      current: true,
      bulletMemoryIds: ['m1', 'm2'],
    },
  ],
  education: [],
  courses: [],
} as unknown as ResumeDraft;

/** Подтверждён один пункт из двух: в документ идёт он, на экране профиля — оба. */
const view = {
  draft,
  savedAt: null,
  projection: { evidenceSnapshot: [{ memoryId: 'm1', statement: CONFIRMED, sourceMessageIds: ['s'] }] },
  evidenceFreshness: { valid: true, stale: [] },
  draftStatements: [
    { memoryId: 'm1', statement: CONFIRMED },
    { memoryId: 'm2', statement: PROPOSED },
  ],
} as unknown as ResumeStudioView;

let shown: Mounted | null = null;
afterEach(() => shown?.unmount());

describe('B811: профиль показывает все пункты черновика', () => {
  it('тексты экрана — все пункты черновика, тексты документа — только подтверждённые', () => {
    expect([...draftStatementsOf(view).values()]).toEqual([CONFIRMED, PROPOSED]);
    expect([...statementsOf(view).values()]).toEqual([CONFIRMED]);
  });

  it('без списка текстов от сервера экран не пустеет: берутся тексты проекции', () => {
    const older = { ...view, draftStatements: undefined } as unknown as ResumeStudioView;
    expect([...draftStatementsOf(older).values()]).toEqual([CONFIRMED]);
  });

  it('строка места несёт оба пункта', () => {
    expect(jobRow(draft.experience[0]!, draftStatementsOf(view)).results).toEqual([CONFIRMED, PROPOSED]);
  });

  it('1440: в ленте опыта видны оба пункта, без пометок', () => {
    shown = mount(
      <DesktopExperience view={view} draft={draft} income={null} />,
    );
    const text = shown.container.textContent ?? '';
    expect(text).toContain(CONFIRMED);
    expect(text).toContain(PROPOSED);
    expect(text).not.toMatch(/не подтвержд|предложен|черновик/iu);
  });

  it('390: в ленте опыта видны оба пункта', () => {
    shown = mount(
      <MobileExperience view={view} draft={draft} />,
    );
    const text = shown.container.textContent ?? '';
    expect(text).toContain(CONFIRMED);
    expect(text).toContain(PROPOSED);
  });
});
