import { expect, it } from 'vitest';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import { LIVENESS_RESERVE_MAX, SELECTION_LIVENESS_TOP } from '../vacancies/selectionLiveness';
import { selectionPlaces } from './selectionTop';

const NOW = Date.parse('2026-12-29T12:00:00.000Z');
const daysAgo = (days: number) => new Date(NOW - days * 86_400_000).toISOString();

const item = (id: string, keys: readonly string[], seenDaysAgo = 1): MatchedVacancyItem =>
  ({
    cluster: {
      id: `cluster-${id}`,
      lastSeenAt: daysAgo(seenDaysAgo),
      sources: keys.map((externalId) => ({ sourceId: 's', externalId })),
    },
  }) as unknown as MatchedVacancyItem;

it('B797: место подборки — строка первой, затем записи её склейки', () => {
  expect(selectionPlaces([item('s:1', ['1', '2']), item('s:3', ['3'])], NOW).top).toEqual([
    ['s:1', 's:2'],
    ['s:3'],
  ]);
});

it('B797: в верх идут первые 600 мест', () => {
  const rows = Array.from({ length: SELECTION_LIVENESS_TOP + 1 }, (_, n) => item(`s:${n}`, []));
  expect(selectionPlaces(rows, NOW).top).toHaveLength(SELECTION_LIVENESS_TOP);
});

it('B941: давно не виденные берутся ниже гарантированного верха, самые давние первыми', () => {
  const rows = Array.from({ length: SELECTION_LIVENESS_TOP + 50 }, (_, n) => item(`s:${n}`, []));
  const guaranteed = SELECTION_LIVENESS_TOP - LIVENESS_RESERVE_MAX;
  rows[guaranteed - 1] = item('high', [], 90);
  rows[guaranteed] = item('border', [], 31);
  rows[SELECTION_LIVENESS_TOP + 10] = item('deep', [], 60);

  expect(selectionPlaces(rows, NOW).older).toEqual([['deep'], ['border']]);
});
