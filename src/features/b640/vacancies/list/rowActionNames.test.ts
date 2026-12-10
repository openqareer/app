import { describe, expect, it } from 'vitest';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { moreLabel, saveLabel } from './rowActionNames';

const cluster = (company?: string) =>
  ({
    canonicalTitle: 'Операционный директор',
    canonicalCompany: company,
  }) as MatchedVacancyItem['cluster'];

describe('имена кнопок строки по макету v2', () => {
  it('сохранить и ещё называют вакансию', () => {
    expect(saveLabel(false, cluster('Гранд Ритейл'))).toBe(
      'Сохранить: Операционный директор, Гранд Ритейл',
    );
    expect(saveLabel(true, cluster('Гранд Ритейл'))).toBe(
      'Сохранено: Операционный директор, Гранд Ритейл',
    );
    expect(moreLabel(cluster('Гранд Ритейл'))).toBe(
      'Ещё: не подходит, скрыть, поделиться. Операционный директор, Гранд Ритейл',
    );
  });

  it('без компании запятой не остаётся', () => {
    expect(saveLabel(false, cluster())).toBe('Сохранить: Операционный директор');
  });
});
