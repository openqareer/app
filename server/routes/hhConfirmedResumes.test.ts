import { describe, expect, it } from 'vitest';
import type { HhResumeSnapshot } from '../../shared/hhCandidateSession';
import { poolItem } from '../testHelpers/b640VacancyHarness';
import { confirmedResumeForVacancy } from './hhConfirmedResumes';

const SNAPSHOT: HhResumeSnapshot = {
  resumes: [
    { id: 'sales', title: 'Менеджер по продажам' },
    { id: 'data', title: 'Инженер данных' },
    { id: 'copy', title: 'Инженер данных' },
  ],
  selected: { id: 'data', title: 'Инженер данных', text: 'т' },
  copies: { other: { sourceId: 'data', copyId: 'copy', stage: 'ready' } } as unknown as NonNullable<HhResumeSnapshot['copies']>,
  readAt: '2026-12-25T10:00:00.000Z',
};
const NOT_CHOSEN: HhResumeSnapshot = { ...SNAPSHOT, selected: null };
const { cluster } = poolItem({ id: 'v1', title: 'Инженер данных', company: 'Ромашка' });
const deps = { multiSourceEngine: { getActiveCluster: () => cluster, getVacancy: () => undefined } } as never;
const pick = (confirmed: readonly string[], snapshot = SNAPSHOT) =>
  confirmedResumeForVacancy(deps, snapshot, new Set(confirmed), 'v1');

describe('B982: резюме автоотклика hh.ru из подтверждённых', () => {
  it('берётся лучшее из подтверждённых, а не лучшее из всех', () => {
    expect(pick(['sales', 'data'])?.selected?.id).toBe('data');
    expect(pick(['sales'], NOT_CHOSEN)?.selected?.id).toBe('sales');
    expect(pick([])).toBeNull();
  });

  it('подтверждённое скрытое резюме годится: кандидат сам его подтвердил', () => {
    const resumes = SNAPSHOT.resumes.map((item) => (item.id === 'data' ? { ...item, hidden: true as const } : item));
    expect(pick(['sales', 'data'], { ...SNAPSHOT, resumes })?.selected?.id).toBe('data');
  });

  it('выбрано одно резюме, подтверждено другое: отклик ждёт', () => {
    expect(pick(['sales'])).toBeNull();
    expect(pick(['sales'], { ...SNAPSHOT, choices: { v1: 'sales' } })?.selected?.id).toBe('sales');
    const copyChosen = { ...SNAPSHOT, selected: { id: 'copy', title: 'Инженер данных', text: 'т' } };
    expect(pick(['sales'], copyChosen)).toBeNull();
    expect(pick(['data'], copyChosen)?.selected?.id).toBe('data');
  });

  it('копия под другую вакансию не берётся, список остаётся полным', () => {
    expect(pick(['copy'], NOT_CHOSEN)).toBeNull();
    expect(pick(['sales'], NOT_CHOSEN)?.resumes).toHaveLength(3);
  });

  it('под вакансию выбрано неподтверждённое: другим его не подменяем', () => {
    const chosen = { ...SNAPSHOT, choices: { v1: 'data' } };
    expect(pick(['sales'], chosen)).toBeNull();
    expect(pick(['sales', 'data'], chosen)?.selected?.id).toBe('data');
  });
});
