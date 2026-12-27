import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { placeCountry } from './placeCountry';

const each = (cases: readonly (readonly [string, string | undefined])[]) =>
  it.each(cases)('%s → %s', (place, code) => {
    expect(placeCountry(place)).toBe(code);
  });

describe('placeCountry: a US state code is not a country (B991)', () => {
  each([
    ['Phoenix, AZ', 'US'],
    ['Baltimore, MD', 'US'],
    ['San Jose, CA', 'US'],
    ['Wilmington, DE', 'US'],
    ['Indianapolis, IN', 'US'],
    ['Irvine, CA', 'US'],
    ['Cambridge, MA', 'US'],
    ['Austin, TX', 'US'],
    ['Palo Alto, CA', 'US'],
    // A small town: the code alone is enough where the country reading is never real.
    ['Hunt Valley, MD', 'US'],
    ['Oro Valley, AZ', 'US'],
    ['Cullman, AL', 'US'],
    ['Houma, LA', 'US'],
    ['Kearney, NE', 'US'],
  ]);
});

describe('placeCountry: the reverse error', () => {
  each([
    ['Hamburg, Hamburg, DE', 'DE'],
    ['Mettmann, Nordrhein-Westfalen, DE', 'DE'],
    ['Berlin, DE', 'DE'],
    ['Munich, BY, DE', 'DE'],
    ['Bangalore, IN', 'IN'],
    ['Bengaluru, KA, IN', 'IN'],
    ['Chennai, TN, IN', 'IN'],
    ['Pune, MH, IN', 'IN'],
    ['Berlin, DE 10115', 'DE'],
    ['DE-Berlin', 'DE'],
    ['IN-Bangalore', 'IN'],
    ['Bengaluru, KA', 'IN'],
    ['Nordrhein-Westfalen, DE', 'DE'],
  ]);
});

describe('placeCountry: the country or the USA is named', () => {
  each([
    ['Scottsdale, AZ, United States', 'US'],
    ['San Francisco, CA, US', 'US'],
    ['US, CA, Santa Clara', 'US'],
    ['US-CA-Menlo Park', 'US'],
    ['MO-St. Louis', 'US'],
    ['Leipzig, SN, Germany', 'DE'],
    ['Germany, Berlin', 'DE'],
    ['Lebanon, NH', 'US'],
    ['Peru, IN, United States', 'US'],
    ['Atlanta, Georgia', 'US'],
    ['Tbilisi, Georgia', 'GE'],
    ['Phoenix, Arizona', 'US'],
    ['United States (Remote)', 'US'],
    ['Petaluma, CA, us', 'US'],
    ['San Francisco, CA USA', 'US'],
    ['India, IN', 'IN'],
    ['Denver, CO Office', 'US'],
    ['Pittsburgh, PA or Remote', 'US'],
    ['Salvador, BA, Brasil', 'BR'],
  ]);
});

describe('placeCountry: US postal code', () => {
  each([
    ['Redwood City, CA 94063', 'US'],
    ['Newark, DE 19711', 'US'],
    ['Honolulu, HI 96813', 'US'],
  ]);
});

describe('placeCountry: Canada', () => {
  each([
    ['Toronto, ON', 'CA'],
    ['Toronto, ON, CA', 'CA'],
    ['Truro, NS, CA', 'CA'],
    ['Montreal, Quebec', 'CA'],
    ['Mississauga, ON L4W 5J1', 'CA'],
    ['Toronto, CA', 'CA'],
  ]);
});

describe('placeCountry: unclear means no country', () => {
  each([
    ['Rietberg, DE', undefined],
    ['Dover, DE', undefined],
    ['Rietberg, DE 33397', undefined],
    ['Vancouver, CA', undefined],
    ['Sheraton Brentwood, TN', undefined],
    ['2209 - Sheraton Brentwood, TN', undefined],
    ['Camp Friendship - Annandale, MN', undefined],
    ['Remote, ME', undefined],
    ['Smalltown, CA', undefined],
    ['Berlin, DE; Austin, TX', undefined],
    ['Rietberg, DE; London, UK', undefined],
    ['London, UK; EMEA', undefined],
    ['2 Locations', undefined],
    ['Remote', undefined],
    ['Удалённо', undefined],
    ['EMEA', undefined],
    ['', undefined],
    ['   ', undefined],
  ]);

  it('reads a Russian place without the region filter (no import cycle)', () => {
    expect(placeCountry('Фокино (Брянская область)')).toBe('RU');
    expect(placeCountry('Севастополь')).toBe('RU');
    const source = readFileSync(new URL('./placeCountry.ts', import.meta.url), 'utf8');
    expect(source).not.toContain('../vacancies/');
  });

  it('takes a missing place as unknown', () => {
    expect(placeCountry(undefined)).toBeUndefined();
    expect(placeCountry(null)).toBeUndefined();
  });
});

describe('placeCountry: places read as before', () => {
  each([
    ['Remote, US', 'US'],
    ['Remote; London, UK', 'GB'],
    ['London, UK | Hybrid', 'GB'],
    ['Berlin, DE; Munich, DE;', 'DE'],
    ['London', 'GB'],
    ['London, UK', 'GB'],
    ['Новосибирск', 'RU'],
    ['Москва, Россия', 'RU'],
    ['Amsterdam, NL', 'NL'],
    ['Singapore', 'SG'],
  ]);
});
