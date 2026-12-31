import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import type { RouteDeps } from './deps';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';

const requested = vi.hoisted(() => [] as { ids: readonly string[]; rank?: number }[]);
vi.mock('./matchedVacancyFit', () => ({
  requestFitForVacancyIds: (_deps: unknown, _id: string, ids: readonly string[], rank?: number) => {
    requested.push({ ids, rank });
  },
}));
vi.mock('./matchedVacancyRoutes', () => ({
  finishMatchedVacanciesYielding: async (snapshot: readonly MatchedVacancyItem[]) => [...snapshot],
}));
vi.mock('./campaignContext', () => ({ readCampaign: () => ({ roles: { value: ['CIO'] } }) }));
vi.mock('../domain/vacancyFitProfileStamp', () => ({ vacancyFitProfileStamp: () => 'profile-1' }));

const { queuePrecomputedSelectionFit } = await import('./precomputedSelectionFit');

const item = (id: string) => ({ cluster: { id } }) as unknown as MatchedVacancyItem;
/** The settings table with one row, as the auto-apply routes keep it. */
function settingsDatabase(enabled: number, pausedUntil: string | null): DatabaseSync {
  const database = new DatabaseSync(':memory:');
  database.exec(
    'CREATE TABLE candidate_auto_apply_settings (candidate_id TEXT PRIMARY KEY, enabled INTEGER, paused_until TEXT)',
  );
  database
    .prepare('INSERT INTO candidate_auto_apply_settings VALUES (?, ?, ?)')
    .run('candidate', enabled, pausedUntil);
  return database;
}

const deps = (plan: 'free' | 'pro', database = settingsDatabase(1, null)) =>
  ({
    config: { billingEnforcement: true },
    billingStore: { accountOfCandidate: async () => ({ plan }) },
    vacancyMechanics: { database },
    candidateStore: { getSnapshot: () => ({}), getCandidateWorkspace: () => ({}) },
  }) as unknown as RouteDeps;

describe('the background precompute queues fits without a list read (02.11, prod 4c43fb31)', () => {
  it('queues the whole campaign selection in relevance order, ranked below the shown page', async () => {
    requested.length = 0;
    const snapshot = Array.from({ length: 45 }, (_, index) => item(`v${index}`));
    await queuePrecomputedSelectionFit(deps('pro'), 'candidate', snapshot);
    expect(requested.map(({ rank }) => rank)).toEqual([0, 20, 40]);
    expect(requested.flatMap(({ ids }) => ids)).toEqual(snapshot.map((row) => row.cluster.id));
  });

  it('Free не считается автоматически: фоновый проход не ставит ни одной строки (лестница 03.12)', async () => {
    requested.length = 0;
    const snapshot = Array.from({ length: 400 }, (_, index) => item(`f${index}`));
    await queuePrecomputedSelectionFit(deps('free'), 'candidate', snapshot);
    expect(requested.flatMap(({ ids }) => ids)).toHaveLength(0);
  });

  it.each([
    ['автоотклики выключены', settingsDatabase(0, null), 0],
    ['автоотклики на паузе', settingsDatabase(1, '2999-01-01T00:00:00.000Z'), 0],
    ['настроек нет', new DatabaseSync(':memory:'), 0],
    ['пауза прошла', settingsDatabase(1, '2020-01-01T00:00:00.000Z'), 3],
  ])('31.12: без кандидата в кабинете, %s', async (_name, database, count) => {
    requested.length = 0;
    await queuePrecomputedSelectionFit(
      deps('pro', database),
      'candidate',
      ['a', 'b', 'c'].map(item),
    );
    expect(requested.flatMap(({ ids }) => ids)).toHaveLength(count);
  });
});
