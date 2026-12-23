import { describe, expect, it } from 'vitest';
import { countryVacancyCount } from '../src/features/relocation/relocationCountryVacancies';
import './geo/serverGeoDirectory';
import { clusterLocations } from './clusterLocations';
import { filteredFacetsOf, type FacetRow } from './listFilterFacets';
import { matchesWhere } from './whereFilter';

const cluster = {
  canonicalLocation: 'London',
  isRemote: false,
  places: [
    { city: 'Лондон', location: 'London' },
    { city: 'Москва', location: 'Москва' },
  ],
};
const row = {
  cluster: { ...cluster, firstObservedAt: '2026-12-01T00:00:00.000Z', sources: [] },
} as FacetRow;

describe('B879: все места кластера', () => {
  it('основное место и остальные города без повторов; один город — как раньше', () => {
    expect(clusterLocations(cluster)).toEqual(['London', 'Москва']);
    expect(clusterLocations({ canonicalLocation: ' Москва ' })).toEqual(['Москва']);
    expect(clusterLocations({})).toEqual([]);
  });

  it('фильтр «Где» берёт страну любого города', () => {
    expect(matchesWhere({ cluster }, ['ru'])).toBe(true);
    expect(matchesWhere({ cluster }, ['abroad'])).toBe(true);
  });

  it('числа «Локаций»: вакансия по разу в каждом своём городе', () => {
    expect(filteredFacetsOf([row]).places).toEqual([
      { location: 'Москва', count: 1 },
      { location: 'London', count: 1 },
    ]);
  });

  it('«Релокация»: вакансия входит в страну любого своего города, один раз', () => {
    const sample = {
      places: [{ location: 'London', also: ['Berlin', 'Hamburg'], count: 1 }],
      total: 1,
      capturedAt: '2026-12-16',
    };
    expect(countryVacancyCount(sample, 'DE')).toBe(1);
    expect(countryVacancyCount(sample, 'GB')).toBe(1);
  });
});
