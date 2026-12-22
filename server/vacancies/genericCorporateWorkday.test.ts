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

  it('B886: одинаковое первое поле не склеивает разные вакансии', async () => {
    const posting = (title: string, tail: string, bullets?: string[]) => ({
      title,
      externalPath: `/job/Sydney/${tail}`,
      ...(bullets ? { bulletFields: bullets } : {}),
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: string | URL) =>
        String(input).includes('/wday/cxs/')
          ? Response.json({
              jobPostings: [
                posting('Lecturer', 'Lecturer_0155001', ['Continuing']),
                posting('Tutor', 'Tutor_0155002', ['Continuing']),
                posting('Cleaner', 'Cleaner_0155003'),
                posting('Cleaner', 'Cleaner_0155004-1'),
              ],
            })
          : new Response(PAGE, { headers: { 'content-type': 'text/html' } }),
      ),
    );
    const found = await fetchGenericCorporateVacancies(source);
    expect(found.map((item) => item.id)).toEqual(
      ['0155001', '0155002', '0155003', '0155004'].map((number) => `career-acme:${number}`),
    );
  });
});
