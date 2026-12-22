import { afterEach, describe, expect, it, vi } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { fetchGenericCorporateVacancies } from './genericCorporateSiteAdapter';
import { isPartialReading } from './partialReading';

vi.mock('../connectors/publicHost', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../connectors/publicHost')>()),
  resolvesPublic: async () => true,
}));

const HOME = 'https://acme.test/';
const TEAM = 'https://acme.test/careers/team';
const source = {
  id: 'src-company-site-acme',
  name: 'Acme',
  type: 'career_site',
  targetUrl: HOME,
} as VacancySourceConfig;

const LISTED = `<html><body><ul>
  <li><a href="/jobs/101-backend-engineer">Backend Engineer</a></li>
</ul><a href="/careers/team">Careers</a></body></html>`;
const TEAM_PAGE = `<html><body><ul>
  <li><a href="/jobs/102-product-designer">Product Designer</a></li>
</ul></body></html>`;
const SHELL = '<html><body><div id="root"></div><script src="/main.js"></script></body></html>';

function serve(team: () => Response): void {
  vi.stubGlobal('fetch', async (url: string | URL) => {
    if (String(url) === HOME) return new Response(LISTED, { status: 200 });
    if (String(url) === TEAM) return team();
    return new Response('', { status: 404 });
  });
}

afterEach(() => vi.unstubAllGlobals());

describe('B886: раздел сайта компании не прочитан', () => {
  const read = async (team: () => Response, render?: () => Promise<string | undefined>) => {
    serve(team);
    const jobs = await fetchGenericCorporateVacancies(source, undefined, render);
    return { titles: jobs.map((job) => job.title), partial: isPartialReading(jobs) };
  };

  it('все страницы ответили — чтение полное', async () => {
    expect(await read(() => new Response(TEAM_PAGE, { status: 200 }))).toEqual({
      titles: ['Backend Engineer', 'Product Designer'],
      partial: false,
    });
  });

  it.each([
    ['сервер отказал', () => new Response('', { status: 503 })],
    [
      'сеть оборвалась',
      () => {
        throw new TypeError('fetch failed');
      },
    ],
  ])('%s — остальные вакансии сайта не снимаются', async (_name, team) => {
    expect(await read(team)).toEqual({ titles: ['Backend Engineer'], partial: true });
  });

  it('раздел рисует скрипт, а отрисовать не вышло — чтение неполное', async () => {
    const shell = () => new Response(SHELL, { status: 200 });
    expect((await read(shell, async () => undefined)).partial).toBe(true);
  });

  it('раздела больше нет — чтение полное', async () => {
    expect((await read(() => new Response('', { status: 404 }))).partial).toBe(false);
  });
});
