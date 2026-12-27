import { describe, expect, it } from 'vitest';
import { detailTextSourceFor, isDetailTextSource } from './detailTextSources';
import { askableSources, type AskableState } from './textAskable';
import { HostPace } from './textLanes';

/** Порядок отсевов до B901: очередь проверялась после разбора каждой площадки. */
function reference(state: AskableState) {
  const { inFlight, nextDueAt, hostPace, needing, priority, massOpen, nowMs } = state;
  return state.sourceIds
    .map((sourceId, position) => ({ sourceId, position }))
    .filter(({ sourceId }) => isDetailTextSource(sourceId) && !inFlight.has(sourceId))
    .filter(({ sourceId }) => (nextDueAt.get(sourceId) ?? 0) <= nowMs)
    .filter(({ sourceId }) => !hostPace.isWaiting(sourceId, nowMs))
    .filter(({ sourceId }) => !needing || needing.has(sourceId) || priority.has(sourceId))
    .filter(({ sourceId }) => needing || !detailTextSourceFor(sourceId)?.anySite)
    .filter(
      ({ sourceId }) =>
        detailTextSourceFor(sourceId)?.family === undefined || priority.has(sourceId) || massOpen,
    );
}

describe('отбор площадок на такт (B901)', () => {
  it('отсев по очереди первым даёт те же площадки в том же порядке', () => {
    let seed = 901;
    const chance = (share: number) => {
      seed = (seed * 48_271) % 2_147_483_647;
      return seed / 2_147_483_647 < share;
    };
    const prefixes = [
      'ats-smartrecruiters-',
      'ats-oracle-',
      'ats-workday-',
      'ats-bamboohr-',
      'company-site-',
      'ats-lever-',
      'feed-',
    ];
    const sourceIds = Array.from(
      { length: 20_000 },
      (_, index) => `${prefixes[index % prefixes.length]}${index}`,
    );
    const pick = (share: number) => new Set(sourceIds.filter(() => chance(share)));

    for (const needing of [pick(0.1), pick(0.9), new Set<string>(), undefined]) {
      for (const massOpen of [true, false]) {
        const state: AskableState = {
          sourceIds,
          inFlight: pick(0.05),
          nextDueAt: new Map([...pick(0.2)].map((id) => [id, chance(0.5) ? 50 : 500])),
          hostPace: new HostPace(),
          needing,
          priority: pick(0.02),
          massOpen,
          nowMs: 100,
        };
        expect(askableSources(state)).toEqual(reference(state));
      }
    }
  });
});
