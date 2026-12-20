import { describe, expect, it, vi } from 'vitest';
import { requireLinkedinPlan } from './tariffQuotaGuard';

type Plan = 'free' | 'basic' | 'pro' | 'max';

function gate(account: { plan: Plan; unlimited: boolean } | null, enforcement = true) {
  const sent: unknown[] = [];
  const reply = {
    code: vi.fn(() => reply),
    header: vi.fn(() => reply),
    type: vi.fn(() => reply),
    send: vi.fn((body: unknown) => { sent.push(body); return reply; }),
  };
  const request = { id: 'r1', log: { warn: vi.fn() } };
  const deps = {
    config: { billingEnforcement: enforcement },
    billingRepository: {},
    billingStore: { accountOfCandidate: async () => account },
  } as never;
  return { sent, run: () => requireLinkedinPlan(deps, request as never, reply as never, 'c1') };
}

describe('B859: LinkedIn только на Max, тариф из хранилища денег', () => {
  it.each<Plan>(['free', 'basic', 'pro'])('%s: отказ 402 feature_locked', async (plan) => {
    const { run, sent } = gate({ plan, unlimited: false });
    expect(await run()).toBe(false);
    expect(JSON.stringify(sent)).toContain('feature_locked');
  });

  it('аккаунта нет: как Free, отказ', async () => {
    expect(await gate(null).run()).toBe(false);
  });

  it('Max и служебный аккаунт без квот проходят', async () => {
    expect(await gate({ plan: 'max', unlimited: true }).run()).toBe(true);
    expect(await gate({ plan: 'free', unlimited: true }).run()).toBe(true);
  });

  it('без включённого биллинга ворота открыты', async () => {
    expect(await gate({ plan: 'free', unlimited: false }, false).run()).toBe(true);
  });
});
