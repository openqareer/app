import { afterEach, describe, expect, it, vi } from 'vitest';
import { placeCountryEnabled } from '../domain/placeCountrySwitch';
import { applicantCountries } from './applicantLocations';
import { regionOfVacancy } from './vacancyGeography';

describe('OPENQAREER_PLACE_COUNTRY (B991)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('is on unless set to off', () => {
    expect(placeCountryEnabled({})).toBe(true);
    expect(placeCountryEnabled({ OPENQAREER_PLACE_COUNTRY: 'on' })).toBe(true);
    expect(placeCountryEnabled({ OPENQAREER_PLACE_COUNTRY: 'off' })).toBe(false);
  });

  it('off brings back the earlier reading of countries and region', () => {
    vi.stubEnv('OPENQAREER_PLACE_COUNTRY', 'off');
    expect(applicantCountries('Wilmington, DE')).toEqual(['DE']);
    expect(regionOfVacancy({ location: 'Berlin, DE' })).toBe('us');
  });
});
