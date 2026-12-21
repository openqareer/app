import { describe, expect, it } from 'vitest';
import { priorityPublishedFiles } from './sitemapPriority';
import { buildSitemapFiles, type SitemapUrl } from './sitemapXml';

const url = (path: string): SitemapUrl => ({ path, lastmod: '2026-12-07' });

describe('priorityPublishedFiles', () => {
  const listings = [
    ...Array.from({ length: 400 }, (_, index) => url(`/vacancies/city-${index}`)),
    url('/salaries'),
    url('/salaries/usa'),
  ];
  const jobs = Array.from({ length: 50 }, (_, index) => url(`/vacancies/c/role/card-${index}`));
  const all = buildSitemapFiles({ listings, jobs });

  it('drops the full card set and caps the busiest listings, keeping salary pages', () => {
    const published = priorityPublishedFiles(all, 150);
    const paths = published.flatMap((file) => (file.urls ?? []).map((item) => item.path));
    expect(published.map((file) => file.name)).toEqual(['static-1.xml', 'listings-1.xml']);
    expect(paths.filter((path) => path.startsWith('/vacancies/city-'))).toHaveLength(150);
    expect(paths).toContain('/vacancies/city-0');
    expect(paths).not.toContain('/vacancies/city-150');
    expect(paths).toContain('/salaries/usa');
    expect(paths.some((path) => path.includes('/card-'))).toBe(false);
  });

  it('publishes the safe cards it is given as one job file (B904)', () => {
    const published = priorityPublishedFiles(all, 150, [url('/vacancies/job/safe-1')]);
    expect(published.map((file) => file.name)).toEqual([
      'static-1.xml',
      'listings-1.xml',
      'jobs-1.xml',
    ]);
    expect(published.at(-1)?.urls?.map((item) => item.path)).toEqual(['/vacancies/job/safe-1']);
  });

  it('leaves the full set untouched for IndexNow and the archive', () => {
    priorityPublishedFiles(all, 10);
    expect(all.flatMap((file) => file.urls ?? [])).toHaveLength(
      all.reduce((sum, file) => sum + file.urlCount, 0),
    );
  });
});
