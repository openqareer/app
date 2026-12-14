import { describe, expect, it } from 'vitest';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { ownSlots } from './ownPlace';

const item = (percent: number | null, blocked = false) =>
  ({
    cluster: { id: String(percent) },
    explanation: {
      fitView:
        percent === null
          ? undefined
          : {
              state: 'ready',
              result: {
                status: 'assessed',
                dataState: 'known',
                coveragePercent: percent,
                coverage: { total: 8 },
                conditionBlocks: blocked ? ['city'] : [],
                requirements: [],
                assessments: [],
              },
            },
    },
  }) as unknown as MatchedVacancyItem;

const where = (slots: ReturnType<typeof ownSlots<{ percent: number }>>) =>
  [...slots].map(([index, rows]) => [index, rows.map((row) => row.percent)]);

describe('своя вакансия в порядке «Совпадение» (g14)', () => {
  const items = [item(86), item(78), item(71), item(null)];

  it('встаёт по проценту между строками подборки', () => {
    expect(where(ownSlots(items, [{ percent: 75 }], 'desc'))).toEqual([[2, [75]]]);
  });

  it('при равном проценте — выше строки подборки', () => {
    expect(where(ownSlots(items, [{ percent: 78 }], 'desc'))).toEqual([[1, [78]]]);
  });

  it('ниже всех посчитанных — перед непосчитанными и непроходящими по условию', () => {
    expect(where(ownSlots(items, [{ percent: 10 }], 'desc'))).toEqual([[3, [10]]]);
    expect(where(ownSlots([item(86), item(90, true)], [{ percent: 10 }], 'desc'))).toEqual([
      [1, [10]],
    ]);
  });

  it('обратный порядок и несколько своих', () => {
    const ascending = [item(40), item(80)];
    expect(
      where(ownSlots(ascending, [{ percent: 90 }, { percent: 50 }, { percent: 60 }], 'asc')),
    ).toEqual([
      [1, [50, 60]],
      [2, [90]],
    ]);
  });
});
