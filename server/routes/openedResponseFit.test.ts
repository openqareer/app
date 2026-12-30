import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { VacancyFitInput } from '../domain/vacancyFit';
import type { VacancyCluster } from '../domain/unifiedVacancy';
import type { RouteDeps } from './deps';

const profile = vi.hoisted(() => ({ stamp: 'p1' }));
vi.mock('./vacancyFitContext', () => ({
  readVacancyFitTarget: (_deps: unknown, id: string) => ({ vacancyId: id }),
  vacancyFitContext: (_deps: unknown, candidateId: string, target: { vacancyId: string }) => ({
    candidateId,
    vacancyId: target.vacancyId,
    profileContextHash: profile.stamp,
  }),
}));
const gate = vi.hoisted(() => ({ admit: vi.fn() }));
vi.mock('./fitCalculationGate', async (original) => {
  const actual = await original<typeof import('./fitCalculationGate')>();
  gate.admit.mockImplementation(actual.admitBackgroundFit);
  return { ...actual, admitBackgroundFit: gate.admit };
});
const { openedResponseRefit } = await import('./openedResponseFit');

const vacancy = (id: string) => ({ id, canonicalTitle: 'Lead', primaryUrl: '', sources: [] }) as unknown as VacancyCluster;
const log = { warn: vi.fn() };

/** Очередь помнит каждую постановку, как таблица расчётов. */
function stand({ state = 'refreshing', sent = null as string | null } = {}) {
  const queued = new Set<string>();
  const key = (input: VacancyFitInput) => `${input.vacancyId}|${input.profileContextHash}`;
  const enqueue = vi.fn((input: VacancyFitInput) => {
    queued.add(key(input));
    return { status: 'pending' };
  });
  const deps = {
    config: {},
    candidateStore: { findSentApplication: () => sent },
    multiSourceEngine: {},
    vacancyMechanics: {
      view: () => ({ state, requirements: [] }),
      hasFitJob: (input: VacancyFitInput) => queued.has(key(input)),
      enqueue,
    },
  } as unknown as RouteDeps;
  return { enqueue, open: (id = 'v1') => openedResponseRefit(deps, 'a', vacancy(id), log as never)() };
}

describe('B990: пересчёт оценки при открытии отклика', () => {
  beforeEach(() => {
    profile.stamp = 'p1';
    log.warn.mockClear();
  });

  it('ставится один раз на изменение профиля и вакансию, сколько бы раз отклик ни открывали', () => {
    const { enqueue, open } = stand();
    expect([open(), open(), open()]).toEqual([true, false, false]);
    open('v2');
    expect(enqueue).toHaveBeenCalledTimes(2);
    profile.stamp = 'p2';
    expect([open(), open()]).toEqual([true, false]);
    expect(enqueue).toHaveBeenCalledTimes(3);
  });

  it.each(['ready', 'failed', 'processing', 'not_requested', 'no_description'])(
    'без устаревшей оценки ничего не ставит: %s',
    (state) => {
      const { enqueue, open } = stand({ state });
      expect(open()).toBe(false);
      expect(enqueue).not.toHaveBeenCalled();
    },
  );

  it('квоту человека не тратит: расчёта он не просил', () => {
    expect(stand().open()).toBe(true);
    expect(gate.admit.mock.lastCall?.[3]).toBe('system');
  });

  it('отправленный отклик не пересчитывает', () => {
    const { enqueue, open } = stand({ sent: 'application-1' });
    expect(open()).toBe(false);
    expect(enqueue).not.toHaveBeenCalled();
  });

  it('сбой постановки отклик не останавливает', () => {
    const { enqueue, open } = stand();
    enqueue.mockImplementation(() => {
      throw new Error('busy');
    });
    expect(open()).toBe(false);
    expect(log.warn).toHaveBeenCalledOnce();
  });
});
