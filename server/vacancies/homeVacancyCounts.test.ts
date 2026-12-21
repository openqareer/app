import { describe, expect, it } from 'vitest';
import { homeVacancyCounts } from './homeVacancyCounts';

const row = (place: string, role: string | undefined, count: number) => ({
  place,
  placeLabel: place,
  role,
  roleLabel: role,
  path: `/vacancies/${place}${role ? `/${role}` : ''}`,
  count,
});

describe('homeVacancyCounts (B888)', () => {
  it('takes city lists and Moscow role pairs, nothing else', () => {
    const counts = homeVacancyCounts([
      row('moscow', undefined, 9313),
      row('perm', undefined, 500),
      row('moscow', 'accountant', 442),
      row('saint-petersburg', 'accountant', 90),
      row('moscow', 'astronaut', 4),
    ]);
    expect(counts).toEqual({
      cities: { moscow: 9313 },
      pairs: { 'moscow/accountant': 442 },
    });
  });

  it('leaves out a pair that has no list instead of printing 0', () => {
    expect(homeVacancyCounts([row('moscow', 'lawyer', 198)]).pairs['moscow/accountant']).toBe(
      undefined,
    );
  });
});
