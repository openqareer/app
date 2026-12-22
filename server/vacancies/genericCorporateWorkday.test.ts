import { afterEach, describe, expect, it, vi } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { fetchGenericCorporateVacancies } from './genericCorporateSiteAdapter';
import { isPartialReading } from './partialReading';

vi.mock('../connectors/publicHost', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../connectors/publicHost')>()),
  resolvesPublic: async () => true,
}));

const source = {
  id: 'career-acme',
  name: 'Acme',
  type: 'career_site',
  targetUrl: 'https://acme.test/careers',
} as VacancySourceConfig;

const PAGE = '<a href="https://acme.wd3.myworkdayjobs.com/AcmeExternal">Open roles</a>';
const JOBS = {
  jobPostings: [
    { title: 'Engineer', externalPath: '/job/London/Engineer_R1', bulletFields: ['R1'] },
  ],
};

describe('B878 · Workday за корпоративным сайтом', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('собирает адрес вакансии с именем доски', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL) =>
        String(input).includes('/wday/cxs/')
          ? Response.json(JOBS)
          : new Response(PAGE, { headers: { 'content-type': 'text/html' } }),
      ),
    );
    const found = await fetchGenericCorporateVacancies(source);
    expect(found.map((item) => item.url)).toEqual([
      'https://acme.wd3.myworkdayjobs.com/AcmeExternal/job/London/Engineer_R1',
    ]);
  });

  it('помечает чтение неполным, когда вакансий на доске больше прочитанных', async () => {
    const serve = (total: number) =>
      vi.stubGlobal(
        'fetch',
        vi.fn(async (input: string | URL) =>
          String(input).includes('/wday/cxs/')
            ? Response.json({ ...JOBS, total })
            : new Response(PAGE, { headers: { 'content-type': 'text/html' } }),
        ),
      );
    serve(45);
    expect(isPartialReading(await fetchGenericCorporateVacancies(source))).toBe(true);
    serve(1);
    expect(isPartialReading(await fetchGenericCorporateVacancies(source))).toBe(false);
  });
});
