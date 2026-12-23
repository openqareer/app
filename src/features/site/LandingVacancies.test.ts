import { describe, expect, it } from 'vitest';
import { vacancySearchPath } from './LandingVacancies';

const INDEX = {
  cities: [
    ['moscow', 'Москва', 9313],
    ['saint-petersburg', 'Санкт-Петербург', 2429],
  ],
  roles: [['accountant', 'Бухгалтер', 900, 'moscow']],
} as const;

describe('vacancySearchPath (B888)', () => {
  it('goes to the catalog when the index is not there', () => {
    expect(vacancySearchPath(null, 'бухгалтер', 'Москва')).toBe('/vacancies');
  });

  it('joins the city and the role of the index', () => {
    expect(vacancySearchPath(INDEX, 'бухгалтер', 'санкт')).toBe(
      '/vacancies/saint-petersburg/accountant',
    );
  });

  it('uses the biggest city of a role when no city is typed', () => {
    expect(vacancySearchPath(INDEX, 'Бухгалтер', '')).toBe('/vacancies/moscow/accountant');
  });

  it('opens the city alone and the catalog for an unknown text', () => {
    expect(vacancySearchPath(INDEX, '', 'Москва')).toBe('/vacancies/moscow');
    expect(vacancySearchPath(INDEX, 'xyz', 'nowhere')).toBe('/vacancies');
  });
});
