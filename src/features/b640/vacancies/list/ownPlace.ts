import { listedGroup } from '../../../../../shared/vacancyListOrder';
import { vacancyFitPercent } from '../../../../../shared/vacancyFitPercent';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import type { SortDir } from './sortModel';

/**
 * Где в подборке стоят свои вакансии при порядке «Совпадение» (g14): номер строки, перед которой
 * вставить. Непосчитанные, непроходящие по условию и мёртвые строки подборки всегда ниже.
 */
export function ownSlots<Row extends { readonly percent: number }>(
  items: readonly MatchedVacancyItem[],
  own: readonly Row[],
  dir: SortDir,
): ReadonlyMap<number, readonly Row[]> {
  const sign = dir === 'desc' ? 1 : -1;
  const ordered = [...own].sort((left, right) => sign * (right.percent - left.percent));
  return ordered.reduce((slots, row) => {
    const found = items.findIndex((item) => {
      const percent = vacancyFitPercent(item.explanation.fitView);
      return listedGroup(item) !== 0 || percent === null || sign * (row.percent - percent) >= 0;
    });
    const index = found === -1 ? items.length : found;
    return slots.set(index, [...(slots.get(index) ?? []), row]);
  }, new Map<number, readonly Row[]>());
}
