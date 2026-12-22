import { describe, expect, it } from 'vitest';
import { mainPagePaths } from './seoMainPages';
import { INTERVIEW_HUB_PATH } from '../../shared/interviewQuestions';
import { staticSitemapUrls } from '../seo/sitemapXml';

describe('main pages for crawl coverage', () => {
  const paths = mainPagePaths();
  it('come from the sitemap sources, without listings, jobs and salaries', () => {
    const source = new Set(staticSitemapUrls().map((url) => url.path));
    expect(paths.length).toBeGreaterThan(50);
    for (const path of paths) {
      expect(source.has(path)).toBe(true);
      expect(path).not.toMatch(/^\/salaries\//u);
      expect(path).not.toMatch(/^\/vacancies\/(?!relocation$)/u);
    }
    expect(paths).toContain('/');
    expect(paths).toContain('/faq');
    expect(paths).toContain('/vacancies');
    expect(paths).toContain('/vacancies/relocation');
    expect(paths.some((path) => path.startsWith(`${INTERVIEW_HUB_PATH}/`))).toBe(true);
  });
  it('are unique and sorted', () => {
    expect(new Set(paths).size).toBe(paths.length);
    expect([...paths].sort()).toEqual(paths);
  });
});
