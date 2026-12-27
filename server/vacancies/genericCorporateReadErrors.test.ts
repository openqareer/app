import { afterEach, describe, expect, it, vi } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { fetchGenericCorporateVacancies } from './genericCorporateSiteAdapter';

vi.mock('../connectors/publicHost', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../connectors/publicHost')>()),
  resolvesPublic: async () => true,
}));

const source = (targetUrl: string): VacancySourceConfig =>
  ({
    id: 'src-acme',
    name: 'Acme',
    type: 'career_site',
    targetUrl,
  }) as VacancySourceConfig;

const HOME = 'https://acme.test/careers';
const BOARD = 'https://jobs.ashbyhq.com/acme';
const API = 'https://api.ashbyhq.com/posting-api/job-board/acme';

function serve(pages: Readonly<Record<string, () => Response>>): void {
  vi.stubGlobal('fetch', async (url: string | URL) => {
    const page = pages[String(url)];
    return page ? page() : new Response('', { status: 404 });
  });
}

afterEach(() => vi.unstubAllGlobals());

describe('B985: сбой чтения — ошибка, а не пустой список', () => {
  it.each([403, 404, 503])('страница списка отвечает %i', async (status) => {
    serve({ [HOME]: () => new Response('', { status }) });
    await expect(fetchGenericCorporateVacancies(source(HOME))).rejects.toThrow();
  });

  it('сеть оборвалась', async () => {
    serve({
      [HOME]: () => {
        throw new TypeError('fetch failed');
      },
    });
    await expect(fetchGenericCorporateVacancies(source(HOME))).rejects.toThrow();
  });

  it('API доски отвечает 404, а на странице списка нет', async () => {
    serve({ [BOARD]: () => new Response('<html><body></body></html>') });
    await expect(fetchGenericCorporateVacancies(source(BOARD))).rejects.toThrow(/404/);
  });

  it('API доски Ashby отвечает 404 — список читается со страницы доски', async () => {
    const data = {
      jobBoard: {
        jobPostings: [{ id: '5e7c7240-bd39', title: 'UA Manager', locationName: 'Remote' }],
      },
    };
    serve({
      [BOARD]: () => new Response(`<script>window.__appData = ${JSON.stringify(data)};\n</script>`),
      [API]: () => new Response('', { status: 404 }),
    });

    const jobs = await fetchGenericCorporateVacancies(source(BOARD));

    expect(jobs.map((job) => [job.title, job.url])).toEqual([
      ['UA Manager', 'https://jobs.ashbyhq.com/acme/5e7c7240-bd39'],
    ]);
  });
});
