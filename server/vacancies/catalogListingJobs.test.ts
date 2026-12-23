import { describe, expect, it } from 'vitest';
import { regionCell } from './catalogListingJobs';
import type { CatalogEntry } from './vacancyCatalogPage';

describe('B912: the region column names a city as the heading does', () => {
  const entry = (location: string) => ({ location, isRemote: false }) as CatalogEntry;

  it('uses the dictionary name of a known city', () => {
    expect(regionCell(entry('New York'))).toContain('Нью-Йорк');
    expect(regionCell(entry('new york city'))).toContain('Нью-Йорк');
    expect(regionCell(entry('San Francisco; London'))).toContain('Сан-Франциско');
  });

  it('keeps a city the dictionary does not know as the source wrote it', () => {
    expect(regionCell(entry('Exton'))).toContain('Exton');
  });
});
