import { describe, expect, it } from 'vitest';
import { extractSemanticHtmlJobs } from './genericCorporateSiteAdapter';

const BASE = 'https://acme.example.com/careers';
const link = (href: string, title: string): string => `<a href="${href}">${title}</a>`;
const HOST = 'https://careers-acme.icims.com';

describe('B911: служебные ссылки iCIMS — не вакансии', () => {
  it('поиск, вход и заставка не заводятся', () => {
    const page = [
      link(`${HOST}/jobs/search?ss=1&amp;searchCategory=27694`, 'Dallas, TX'),
      link(`${HOST}/jobs/search`, 'Current Vacancies'),
      link(`${HOST}/jobs/intro?hashed=-435683805`, 'Search Careers'),
      link(`${HOST}/jobs/login?loginOnly=1`, 'SIGN IN'),
      link(`${HOST}/jobs/dashboard`, 'My profile'),
    ].join('');
    expect(extractSemanticHtmlJobs(page, BASE)).toEqual([]);
  });

  it('вакансия iCIMS и такие же пути на других сайтах остаются', () => {
    const page =
      link(`${HOST}/jobs/4512/data-analyst/job`, 'Data Analyst') +
      link('https://acme.example.com/jobs/search-engineer', 'Search Engineer');
    expect(extractSemanticHtmlJobs(page, BASE).map(({ title }) => title)).toEqual([
      'Data Analyst',
      'Search Engineer',
    ]);
  });
});
