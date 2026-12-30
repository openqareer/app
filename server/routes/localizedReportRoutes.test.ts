/** B921: отчёт на языке — из готового снимка, `noindex`, с выключателем; поиск и русский не меняются. */
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import fastify from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { REPORT_LANGUAGES, type CountryReport } from '../../shared/foreignReport';
import { articleAlternates } from '../../shared/guides/localizedRoutes';
import { articleSitemapPathsOf } from '../../shared/guides/localizedPaths';
import { LOCALIZED_ARTICLES } from '../../shared/guides/localized';
import { alternateLinks, localizedSitemapPaths } from '../../shared/siteLanguages';
import { resetCountryReports, setCountryReport } from '../salaryMarket/countryReportCache';
import { registerLocalizedReportRoutes, reportTemplateFile } from './localizedReportRoutes';

const root = mkdtempSync(join(tmpdir(), 'oq-reports-'));
for (const code of REPORT_LANGUAGES)
  writeFileSync(
    join(root, reportTemplateFile(code)),
    '<html><head><title>x</title><meta name="description" content="x"></head>' +
      '<body>%%SALARY_CONTENT%%</body></html>',
  );

const report: CountryReport = {
  readAt: '2026-12-30T08:00:00.000Z',
  openings: 1000,
  remote: 100,
  companies: 40,
  cities: [{ slug: 'london', count: 1000 }],
  roles: [{ label: 'Nurse', count: 12 }],
  pay: {
    median: 45_000,
    low: 35_000,
    high: 60_000,
    sign: '£',
    period: 'year',
    sampleSize: 40,
    withSalary: 40,
    readAt: '2026-12-30T08:00:00.000Z',
    sources: [],
  },
};

const app = (foreignReports?: boolean) => {
  const server = fastify();
  registerLocalizedReportRoutes(server, { staticRoot: root, foreignReports });
  return server;
};

afterEach(resetCountryReports);

describe('отчёты на других языках', () => {
  it('до первого расчёта — 503, после — страница с обоими рынками и noindex', async () => {
    const server = app();
    expect((await server.inject('/en/reports')).statusCode).toBe(503);
    setCountryReport('US', report);
    expect((await server.inject('/en/reports')).statusCode).toBe(503);
    setCountryReport('GB', report);
    const page = await server.inject('/en/reports');
    expect(page.statusCode).toBe(200);
    expect(page.body).toContain('noindex, follow');
    expect(page.body).toContain('United Kingdom');
    expect(page.body).toContain('£45,000');
    expect(page.body).not.toMatch(/[а-яё]/iu);
  });

  it('у Бразилии нет зарплат и ролей', async () => {
    setCountryReport('BR', { ...report, roles: [], pay: undefined });
    const page = await app().inject('/pt-br/reports');
    expect(page.statusCode).toBe(200);
    expect(page.body).not.toMatch(/£|R\$|salary-calculator|\/pt-br\/salaries/u);
    expect(page.body).not.toContain('h-BR-cities');
    expect(page.body).not.toMatch(/[а-яё]/iu);
  });

  it('выключенные отвечают 404', async () => {
    setCountryReport('DE', report);
    expect((await app(false).inject('/de/reports')).statusCode).toBe(404);
  });

  it('не идут в карту сайта и hreflang; руководства тоже', () => {
    expect(alternateLinks('/reports')).toEqual([]);
    expect(localizedSitemapPaths().filter((path) => path.endsWith('/reports'))).toEqual([]);
    expect(LOCALIZED_ARTICLES.filter((article) => article.kind === 'guides')).toHaveLength(13);
    expect(
      articleSitemapPathsOf(LOCALIZED_ARTICLES).filter((path) => path.includes('/guides')),
    ).toEqual([]);
    expect(articleAlternates('/guides')).toEqual([]);
  });
});
