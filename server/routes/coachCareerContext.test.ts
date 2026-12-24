import { describe, expect, it } from 'vitest';
import { DEFAULT_DECISION_PROFILE } from '../../shared/workPreferences';
import { buildCoachCareerContext } from './coachCareerContext';

function floorFor(salaryCurrency: string) {
  const profile = { ...DEFAULT_DECISION_PROFILE, salaryCurrency, salaryFloor: 3_000 };
  const candidateStore = {
    decisionProfileRepo: { get: () => profile },
    getSnapshot: () => ({ memory: [], resume: null }),
    getCandidateWorkspace: () => null,
  };
  return buildCoachCareerContext({ candidateStore } as never, 'candidate').salaryFloorRubles;
}

describe('B935: порог, который читает консультант', () => {
  it('в рублях передаётся, в другой валюте — нет', () => {
    expect(floorFor('RUB')).toBe(3_000);
    expect(floorFor('USD')).toBeNull();
  });
});
