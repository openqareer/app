import { describe, expect, it, vi } from 'vitest';
import type { CandidateAccount } from '../billing/candidateAccount';
import { inBackground } from '../billing/gateBilling';
import { admitBackgroundBatch, admitBackgroundFit, admitFitCalculation } from './fitCalculationGate';

const PERIOD = { startedAt: '2026-12-01T00:00:00.000Z', endsAt: '2027-01-01T00:00:00.000Z' };
const paid: CandidateAccount = {
  userId: 'u1', username: 'u1', plan: 'basic', unlimited: false, exempt: false,
  llmAccess: true, period: PERIOD, calendarMonth: true,
};
const input = { vacancyId: 'v1', profileContextHash: 'h1' };

function fixture(found: CandidateAccount | null | 'down') {
  const reads = vi.fn(async () => {
    if (found === 'down') throw new Error('pg down');
    return found;
  });
  const ladder = {
    account: vi.fn(() => paid),
    consumeManualFit: vi.fn(() => ({ kind: 'allowed', charged: false })),
    consumeFitCalculation: vi.fn(() => ({ kind: 'allowed', charged: true })),
    consumeFitCalculations: vi.fn((_c: string, keys: readonly string[]) => ({
      allowed: new Set(keys), charged: new Set(keys), busy: false,
    })),
    releaseFitCalculation: vi.fn(),
    releaseManualFit: vi.fn(),
  };
  const withAccount = vi.fn(() => ({ ladder, consultation: {} }));
  const deps = {
    config: { billingEnforcement: true, usersDatabase: { kind: 'postgres', urls: [] } },
    billingStore: { accountOfCandidate: reads },
    billingRepository: { withAccount },
  } as never;
  return { deps, reads, ladder, withAccount };
}

describe('B859: ворота подбора при пользователях в PostgreSQL', () => {
  it('вне держателя (аккаунт не прочитан): фон пропускает проход, запрос получает отказ «занято»', () => {
    const { deps, ladder } = fixture(paid);
    expect(admitBackgroundFit(deps, 'c1', input)).toBeNull();
    expect(admitBackgroundBatch(deps, 'c1', [input] as never)).toMatchObject({ admitted: [] });
    const manual = admitFitCalculation(deps, 'c1', input, 'not_requested');
    expect(manual.refusal?.code).toBe('fit_busy');
    expect(ladder.consumeFitCalculation).not.toHaveBeenCalled();
  });

  it('фоновый проход: одно чтение на проход и один набор репозиториев на сотню вакансий', async () => {
    const { deps, reads, ladder, withAccount } = fixture(paid);
    const admitted = await inBackground(deps, 'c1', () =>
      Array.from({ length: 100 }, (_, i) => admitBackgroundFit(deps, 'c1', { vacancyId: `v${i}`, profileContextHash: 'h' })));
    expect(admitted.every((ticket) => ticket !== null)).toBe(true);
    expect(reads).toHaveBeenCalledTimes(1);
    expect(withAccount).toHaveBeenCalledTimes(1);
    expect(ladder.consumeFitCalculation).toHaveBeenCalledTimes(100);
  });

  it('хранилище упало: проход пропущен без записи отказа и без расхода квоты, ошибка наружу не уходит', async () => {
    const { deps, ladder } = fixture('down');
    const ticket = await inBackground(deps, 'c1', () => admitBackgroundFit(deps, 'c1', input));
    expect(ticket).toBeNull();
    expect(ladder.consumeFitCalculation).not.toHaveBeenCalled();
  });

  it('аккаунта действительно нет (хранилище прочитано): Free, фон не считает', async () => {
    const { deps, ladder } = fixture(null);
    ladder.account.mockReturnValue({ ...paid, plan: 'free' } as never);
    expect(await inBackground(deps, 'c1', () => admitBackgroundFit(deps, 'c1', input))).toBeNull();
  });
});
