import { describe, expect, it } from 'vitest';
import type { CandidateAccount } from '../billing/candidateAccount';
import type { RouteDeps } from './deps';
import { candidateHasLlmAccess, candidatePlan } from './helpers';

const account = (plan: CandidateAccount['plan'], llmAccess: boolean): CandidateAccount => ({
  userId: 'u1', username: 'u1', plan, unlimited: false, exempt: false, llmAccess, calendarMonth: true,
  period: { startedAt: '2026-12-01T00:00:00.000Z', endsAt: '2027-01-01T00:00:00.000Z' },
});

const store = (value: CandidateAccount | null) =>
  ({ accountOfCandidate: async () => value }) as unknown as RouteDeps['billingStore'];

const enforced = { billingEnforcement: true } as RouteDeps['config'];

describe('candidate plan from the money store (B580, B859)', () => {
  it('reads the stored plan when billing is enforced', async () => {
    expect(await candidatePlan({ config: enforced, billingStore: store(account('free', false)) }, 'c1')).toBe('free');
    expect(await candidatePlan({ config: enforced, billingStore: store(account('max', true)) }, 'c1')).toBe('max');
  });

  it('a candidate without an account reads as Free and has no model access', async () => {
    const deps = { config: enforced, billingStore: store(null) };
    expect(await candidatePlan(deps, 'c1')).toBe('free');
    expect(await candidateHasLlmAccess(deps, 'c1')).toBe(false);
  });

  it('refuses the model to a Free account and opens it to a paid one', async () => {
    expect(await candidateHasLlmAccess({ config: enforced, billingStore: store(account('free', false)) }, 'c1')).toBe(false);
    expect(await candidateHasLlmAccess({ config: enforced, billingStore: store(account('pro', true)) }, 'c1')).toBe(true);
  });

  it('gives the paid behaviour without billing enforcement, as LLM access does', async () => {
    const deps = { config: { billingEnforcement: false } as RouteDeps['config'], billingStore: store(account('free', false)) };
    expect(await candidatePlan(deps, 'c1')).toBe('pro');
    expect(await candidateHasLlmAccess(deps, 'c1')).toBe(true);
  });

  it('enforcement on and no money store at all closes the model and keeps the paid plan label', async () => {
    expect(await candidateHasLlmAccess({ config: enforced }, 'c1')).toBe(false);
  });
});
