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

describe('placeCountry: a town the dictionary does not know with DE', () => {
  each([
    ['Rietberg, DE', 'DE'],
    ['Rietberg, DE 33397', 'DE'],
    ['Bensheim, DE', 'DE'],
    ['Görlitz, DE', 'DE'],
    ['Königsberg, DE', 'DE'],
    ['BY, DE', 'DE'],
    ['Millsboro, DE', 'US'],
    ['Frankford, DE', 'US'],
    ['Georgetown, DE', 'US'],
    ['Sussex County, DE', 'US'],
  ]);
});

describe('placeCountry: an unknown town with a state code', () => {
  each([
    ['Sheraton Brentwood, TN', 'US'],
    ['2209 - Sheraton Brentwood, TN', 'US'],
    ['Camp Friendship - Annandale, MN', 'US'],
    ['Goleta, CA', 'US'],
    ['Ashburn, VA', 'US'],
    ['Leominster, MA', 'US'],
    ['BC, CA', undefined],
    ['Xanxerê, SC', undefined],
    ['Federal, CAPI, AR', undefined],
    ['Juncos, PR', undefined],
    ['Жабинка', 'BY'],
    ['Талгар', 'KZ'],
  ]);
});

describe('placeCountry: errors found on the production sample', () => {
  each([
    ['<div>\n\t&nbsp;&nbsp;Paris\n</div>', 'FR'],
    ['Herblay-sur-Seine, IDF, fr', 'FR'],
    ['Bozeman, Montana, United States; Open to Remote', 'US'],
    ['Windsor, UK', 'GB'],
    ['Monterrey, N.L., Mexico', 'MX'],
    ['Haag, St., CH', 'CH'],
    ['PA - Philadelphia, 1701 John F Kennedy Blvd', 'US'],
    ['CA - MONTREAL HUB (PQMON)', 'CA'],
    ['CA - Sacramento Center', 'US'],
    ['2807 Plaza Drive, Peru, IL - Peru, IL 61354', 'US'],
    ['QLD - Kelvin Grove - 341 Kelvin Grove Road', 'AU'],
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
    ['Dover, DE', 'US'],
    ['New Castle, DE', 'US'],
    ['Doetinchem, NL', 'NL'],
    ['Streeterville, Chicago, IL', 'US'],
    ['CA - Orange County', 'US'],
    ['Georgia - Kennesaw', 'US'],
    ['Eagle&apos;s View of Rantoul, Rantoul, IL, US', 'US'],
    ['Köln | Rudolfplatz | Ehrenfeld', 'DE'],
    ['Centrum Brussel, Brussels, Belgique', 'BE'],
    ['Witham YMCA - Lebanon, IN 46052', 'US'],
    ['Mexico, MO 65265', 'US'],
    ['TX, Austin', 'US'],
    ['Houston/Corporate', 'US'],
    ['São Paulo/SP', 'BR'],
    ['Whitefield, Bengaluru, Karnataka', 'IN'],
    ['UNLV1-Main Campus, Las Vegas', 'US'],
    ['Kenwood Towne Centre, Cincinnati, OH (10082)', 'US'],
    ['Southport, Liverpool, Vereinigtes Königreich', 'GB'],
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
    ['Vancouver, CA', undefined],
    ['Remote, ME', undefined],
    ['Remote-LA', undefined],
    ['BF-1 (Lakeshore)', undefined],
    ['Berlin, DE / Smalltown, SC', undefined],
    ['Toronto/Austin', undefined],
    ['Egham, Surrey', undefined],
    ['Smalltown, SC', undefined],
    ['Berlin, DE; Austin, TX', undefined],
    ['Smalltown, SC; London, UK', undefined],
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
    ['Жодино', 'BY'],
    ['Полоцк', 'BY'],
    ['Симферополь', 'UA'],
    ['Москва, Россия', 'RU'],
    ['Amsterdam, NL', 'NL'],
    ['Singapore', 'SG'],
  ]);
});
