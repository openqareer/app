import { DatabaseSync } from 'node:sqlite';
import { expect, it, vi } from 'vitest';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import type { RouteDeps } from './deps';

vi.mock('./vacancyFitContext', () => ({
  readVacancyFitTarget: (_deps: unknown, id: string) => ({ id }),
  createVacancyFitContextReader: () => (target: { id: string }) => ({ vacancyId: target.id }),
}));
vi.mock('./matchedVacancyRoutes', () => ({
  finishMatchedVacanciesYielding: async (snapshot: readonly MatchedVacancyItem[]) => [...snapshot],
}));
vi.mock('./campaignContext', () => ({ readCampaign: () => ({ roles: { value: ['CIO'] } }) }));
vi.mock('../domain/vacancyFitProfileStamp', () => ({ vacancyFitProfileStamp: () => 'profile-1' }));
vi.mock('../candidate/sqliteCandidateAutomationRepository', () => ({ autoApplyIsOn: () => true }));

const { queuePrecomputedSelectionFit } = await import('./precomputedSelectionFit');

/** Auto-apply finds new vacancies by their percent: the ceiling of recounts must not hide them. */
it('автоотклики: новая вакансия получает первую оценку и при исчерпанном пределе пересчёта', async () => {
  const enqueue = vi.fn(() => ({ status: 'pending' }));
  const deps = {
    config: { billingEnforcement: false },
    candidateStore: { getSnapshot: () => ({}), getCandidateWorkspace: () => ({}) },
    vacancyMechanics: {
      database: new DatabaseSync(':memory:'),
      hasCurrentResult: () => false,
      hasPreviousVersionResult: () => false,
      fitJobHoldsKey: () => false,
      takeFitRefreshSlot: () => false,
      view: ({ vacancyId }: { vacancyId: string }) => ({
        state: vacancyId.startsWith('new') ? 'not_requested' : 'refreshing',
        requirements: [],
      }),
      enqueue,
    },
  } as unknown as RouteDeps;
  const snapshot = ['old-1', 'new-1', 'old-2', 'new-2'].map(
    (id) => ({ cluster: { id } }) as unknown as MatchedVacancyItem,
  );
  await queuePrecomputedSelectionFit(deps, 'candidate', snapshot);
  const queued = (enqueue.mock.calls as unknown as [{ vacancyId: string }][]).map(
    ([input]) => input.vacancyId,
  );
  expect(queued).toEqual(['new-1', 'new-2']);
});
