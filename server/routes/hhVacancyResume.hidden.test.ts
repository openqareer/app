import { describe, expect, it } from 'vitest';
import type { HhResumeSnapshot } from '../../shared/hhCandidateSession';
import { resumesForVacancy } from './hhVacancyResume';

/** Вакансии в пуле нет: остаётся выбор кандидата под неё или общий. */
const deps = {
  multiSourceEngine: { getActiveCluster: () => undefined, getVacancy: () => undefined },
} as unknown as Parameters<typeof resumesForVacancy>[0];
const snapshot: HhResumeSnapshot = {
  readAt: '2026-12-27T10:00:00.000Z',
  resumes: [
    { id: 'cio', title: 'IT Директор' },
    { id: 'coo', title: 'Операционный директор', hidden: true },
  ],
  selected: { id: 'coo', title: 'Операционный директор', text: 'Опыт' },
};
const chosenId = (value: HhResumeSnapshot) => resumesForVacancy(deps, value, 'v1').selected?.id;

describe('B982: скрытое на hh.ru резюме под вакансию', () => {
  it('само не берётся, даже если оно общее выбранное', () => {
    expect(chosenId(snapshot)).toBeUndefined();
  });

  it('берётся, когда кандидат сам выбрал его под эту вакансию', () => {
    expect(chosenId({ ...snapshot, choices: { v1: 'coo' } })).toBe('coo');
  });

  it('исходное скрыто — копия под другую вакансию вместо него не уходит', () => {
    const copies = {
      v2: { sourceId: 'coo', knownIds: ['coo'], stage: 'ready' as const, copyId: 'copy-2' },
    };
    const selected = { id: 'copy-2', title: 'Операционный директор', text: 'Опыт' };
    const resumes = [...snapshot.resumes, { id: 'copy-2', title: 'Операционный директор' }];
    expect(chosenId({ ...snapshot, resumes, selected, copies })).toBeUndefined();
  });

  it('скрыто по странице видимости, а в списке пометки нет — тоже не берётся', () => {
    const resumes = snapshot.resumes.map(({ id, title }) => ({ id, title }));
    const place = { title: 'COO', company: 'Ромашка' };
    const sections = { places: [place] } as unknown as NonNullable<NonNullable<HhResumeSnapshot['selected']>['sections']>;
    const selected = { ...snapshot.selected!, sections, visibility: 'hidden' as const };
    expect(chosenId({ ...snapshot, resumes, selected })).toBeUndefined();
  });

  it('видимость не прочитана — как прежде, общее выбранное', () => {
    const resumes = snapshot.resumes.map(({ id, title }) => ({ id, title }));
    expect(chosenId({ ...snapshot, resumes })).toBe('coo');
  });
});
