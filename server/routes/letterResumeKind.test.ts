import { describe, expect, it } from 'vitest';
import type { RouteDeps } from './deps';
import { letterResumeKind } from './letterApprovalResume';

const deps = (plan: 'free' | 'basic' | 'pro' | 'max') =>
  ({
    config: { billingEnforcement: true },
    billingStore: { accountOfCandidate: async () => ({ plan }) },
  }) as unknown as RouteDeps;

describe('вид резюме по тарифу (B859)', () => {
  it('Free прикладывает общее резюме, платные тарифы — резюме под вакансию', async () => {
    expect(await letterResumeKind(deps('free'), 'c1')).toBe('master');
    expect(await letterResumeKind(deps('basic'), 'c1')).toBe('targeted');
    expect(await letterResumeKind(deps('max'), 'c1')).toBe('targeted');
  });
});
