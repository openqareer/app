import { describe, expect, it } from 'vitest';
import {
  CITY_COUNTRY,
  COUNTRY_NAMES,
  RUSSIAN_CITY_DISTRICT,
  US_CITY_STATE,
  US_STATES,
  US_STATE_NAMES,
} from '../../shared/locationGazetteer';
import { latinCityName } from '../../shared/placeNames';
import { catalogPlaceOf } from './vacancyCatalogFacets';
import type { CatalogEntry } from './vacancyCatalogPage';

const at = (location: string | undefined, isRemote = false) =>
  catalogPlaceOf({ location, isRemote } as CatalogEntry);

describe('место каталога по полной строке (города-тёзки)', () => {
  it.each([
    'Москва',
    'Moscow',
    'Москва, Россия',
    'Moscow, Russia',
    'Moscow, RU',
    'Moscow, Russian Federation',
    'Москва, Москва',
    'Moscow, Moscow Oblast, Russia',
    'Москва, м. Сокол',
    'Москва, Россия, Moscow, ID',
  ])('«%s» остаётся в разделе Москвы', (location) => {
    expect(at(location)?.slug).toBe('moscow');
  });

  it.each([
    ['Moscow, ID, United States', 'moscow-id', 'Moscow, ID'],
    ['Moscow, Idaho', 'moscow-id', 'Moscow, ID'],
    ['Moscow, ID', 'moscow-id', 'Moscow, ID'],
    ['Moscow, Idaho, USA', 'moscow-id', 'Moscow, ID'],
  ])('«%s» уходит в свой раздел', (location, slug, label) => {
    expect(at(location)).toEqual({ slug, label });
  });

  it('Paris, TX не попадает в раздел Парижа, а Paris, France остаётся', () => {
    expect(at('Paris, TX, United States')?.slug).toBe('paris-tx');
    expect(at('Paris, France')?.slug).toBe('paris');
    expect(at('Paris, Île-de-France, France')?.slug).toBe('paris');
  });

  it('двухбуквенный код страны не принимается за штат', () => {
    expect(at('Berlin, DE')?.slug).toBe('berlin');
    expect(at('Berlin, Germany')?.slug).toBe('berlin');
    expect(at('San Francisco, CA, United States')?.slug).toBe('san-francisco');
  });

  it('город, о стране которого справочник не знает, не трогается', () => {
    expect(at('Springfield, IL, United States')?.slug).toBe('springfield');
  });

  it('чужая страна без штата не идёт в раздел города-тёзки', () => {
    expect(at('Moscow, Belarus')).toBeNull();
    expect(at('Moscow, Belarus', true)?.slug).toBe('remote');
  });

  it('код, который бывает и штатом, и страной, сам страну не называет', () => {
    expect(at('San Francisco, CA')?.slug).toBe('san-francisco');
    expect(at('San Francisco, CA, United States')?.slug).toBe('san-francisco');
    expect(at('Munich, BY, Germany')?.slug).toBe('munich');
    expect(at('München, BY, de')?.slug).toBe('munich');
    expect(at('Berlin, DE')?.slug).toBe('berlin');
    expect(at('London, ON, CA')).toBeNull();
  });

  it('домашняя страна в хвосте оставляет город дома', () => {
    expect(at('Munich, BY, Germany')?.slug).toBe('munich');
    expect(at('Berlin, Berlin, Germany')?.slug).toBe('berlin');
  });

  it('несколько мест через «;»: разбирается только первое', () => {
    expect(at('New York, NY; San Francisco, CA')?.slug).toBe('new-york');
    expect(
      at('Amsterdam, North Holland, Netherlands; Berlin, Berlin, Germany; London, UK')?.slug,
    ).toBe('amsterdam');
    expect(at('Москва, Россия; Алматы, Казахстан')?.slug).toBe('moscow');
  });

  it('строки из прогона по проду (B889, второй круг)', () => {
    expect(at('Warsaw, IN, United States')?.slug).toBe('warsaw-in');
    expect(at('München, BY')?.slug).toBe('munich');
    expect(at('Berlin, Germany or Palo Alto, CA or Zurich, Switzerland')?.slug).toBe('berlin');
    expect(at('Berlin, Germany / Palo Alto, CA')?.slug).toBe('berlin');
    expect(at('Berlin, Germany | Palo Alto, CA')?.slug).toBe('berlin');
    expect(at('London, Ontario, Canada')).toBeNull();
    expect(at('London, ON, Canada')).toBeNull();
    expect(at('Paris, United States')).toBeNull();
    expect(at('Saint Petersburg, FL')?.slug).toBe('saint-petersburg-fl');
    expect(at('Belgrade, MT')?.slug).not.toBe('belgrade');
    expect(at('Hamburg, NY')?.slug).toBe('hamburg-ny');
    for (const tail of ['US', ' US', 'USA', 'U.S.', 'U.S.A.', 'United States of America']) {
      expect(at(`Warsaw, IN, ${tail}`)?.slug).toBe('warsaw-in');
    }
    expect(at('Paris, US')).toBeNull();
    expect(at(' Warsaw, IN, US')?.slug).toBe('warsaw-in');
    expect(at('Berlin, CT')?.slug).toBe('berlin-ct');
    expect(at('Amsterdam, NH')?.slug).toBe('amsterdam-nh');
    expect(at('Amsterdam, , United States')).toBeNull();
    expect(at('Amsterdam, , United States', true)?.slug).toBe('remote');
  });

  it('тёзки, которые остаются отдельными', () => {
    expect(at('Warsaw, IN')).toBeNull();
    expect(at('Saint Petersburg, FL')?.slug).toBe('saint-petersburg-fl');
    expect(at('Belgrade, MT')?.slug).not.toBe('belgrade');
    expect(at('Paris, TX')?.slug).toBe('paris-tx');
    expect(at('London, Ontario, Canada')).toBeNull();
    expect(at('Hamburg, NY')?.slug).toBe('hamburg-ny');
  });

  /** Каждый известный город с обычными хвостами своей страны остаётся в своём разделе. */
  it('весь справочник: город с хвостом своей страны остаётся дома', () => {
    const cities: [string, string, string[]][] = [];
    const namesOf = (country: string) =>
      Object.entries(COUNTRY_NAMES)
        .filter(([, name]) => name === country)
        .flatMap(([key]) => [key, key.toUpperCase()]);
    for (const city of Object.keys(RUSSIAN_CITY_DISTRICT)) cities.push([city, 'Россия', []]);
    for (const [city, country] of Object.entries(CITY_COUNTRY)) cities.push([city, country, []]);
    let checked = 0;
    for (const [ruName, country, extra] of cities) {
      const slug = latinCityName(ruName);
      if (!slug) continue;
      const label = slug.replace(/-/gu, ' ');
      const tails = [...namesOf(country), ...extra];
      if (country === 'США') {
        const state = US_CITY_STATE[ruName];
        const code = Object.entries(US_STATES).find(([, name]) => name === state)?.[0];
        if (code) tails.push(code, `${code}, United States`, `${code}, USA`);
        for (const [name, short] of Object.entries(US_STATE_NAMES)) {
          if (short === code) tails.push(name, `${name}, United States`);
        }
      }
      for (const tail of tails) {
        const place = at(`${label}, ${tail}`);
        expect(place?.slug, `${label}, ${tail}`).toBe(slug);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(300);
  });
});
