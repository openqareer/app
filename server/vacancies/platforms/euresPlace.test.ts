import { describe, expect, it } from 'vitest';
import { euresPlan } from './eures';
import { countriesOf, placesOf } from './euresPlace';
import type { BuildEnv } from './partitionReader';

describe('место EURES', () => {
  it('из списка — названия стран, без кодов стран и NUTS', () => {
    expect(countriesOf({ AT: ['AT31'], DE: ['DE600', null], EL: [], UK: [] })).toBe(
      'Austria, Germany, Greece, United Kingdom',
    );
  });

  it('из карточки — город и страна, регион-код не пишется', () => {
    const at = { countryCode: 'at', region: 'at31', cityName: 'Sankt Florian am Inn' };
    expect(placesOf([at, at, { countryCode: 'ie', region: null, cityName: null }])).toBe(
      'Sankt Florian am Inn, Austria; Ireland',
    );
  });

  it('взятую с кодом страны перечитывает и пишет город, текст не теряет', async () => {
    const env = {
      client: {
        pause: async () => {},
        getJson: async () => ({
          preferredLanguage: 'de',
          jvProfiles: { de: { locations: [{ countryCode: 'at', cityName: 'Linz' }] } },
        }),
      },
      context: { observedAt: '2026-12-24T00:00:00.000Z', sourceName: 'EURES' },
      sourceId: 'src-fh-eures',
      known: () => ({ location: 'AT', fullDescription: 'Full text', company: 'Acme' }),
      takeDetail: () => true,
      detailFailed: () => {},
    } as unknown as BuildEnv;
    const row = {
      id: 'x1',
      title: 'Engineer',
      creationDate: Date.parse('2026-12-20'),
      locationMap: { AT: ['AT31'] },
    };
    const built = await euresPlan.build(row, env);
    expect(built).toMatchObject({ location: 'Linz, Austria', fullDescription: 'Full text' });
  });
});
