import { afterEach, describe, expect, it, vi } from 'vitest';
import { boardJobs } from '../companyDirectory/siteDiscovery/atsBoards';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { DEFAULT_VACANCY_SOURCES } from './defaultVacancySources';
import { buildMultiSourceFetcher } from './multiSourceFetcher';
import type { SourceReading } from './multiSourceVacancyEngine';

vi.mock('../connectors/publicHost', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../connectors/publicHost')>()),
  resolvesPublic: async () => true,
}));

const refuse = () => {
  throw new Error('the fetcher must not reach any platform in this test');
};
const fetcher = () =>
  buildMultiSourceFetcher(refuse, refuse, undefined, { sleep: async () => {}, now: () => 0 });
const registered = (id: string): VacancySourceConfig => ({
  ...DEFAULT_VACANCY_SOURCES.find((source) => source.id === id)!,
});
const BOARD_URLS: Readonly<Record<string, string>> = {
  'ats-trinethire-1234-acme': 'https://app.trinethire.com/companies/1234-acme/jobs',
  'ats-coveto-k1234': 'https://k1234.coveto.de/public/rss/',
  'ats-darwinbox-acme.darwinbox.in': 'https://acme.darwinbox.in/ms/candidateapi/job/alljobs',
};
const board = (id: string): VacancySourceConfig => ({
  id,
  name: 'Acme',
  type: 'json_api',
  enabled: true,
  targetUrl: BOARD_URLS[id]!,
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
});

/** Площадка отвечает на всё одним и тем же; возвращает список спрошенных адресов. */
function answerAll(status: number, body: string): string[] {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (url: string | URL) => {
    asked.push(String(url));
    return new Response(body, { status });
  });
  return asked;
}

const CHALLENGE = '<html><title>Just a moment...</title>cf-chl cloudflare</html>';

afterEach(() => vi.unstubAllGlobals());

describe('B998: отказ площадки не обходится', () => {
  it.each([
    ['общее чтение JSON', () => registered('src-themuse'), 403],
    ['страница Cloudflare с 503', () => registered('src-themuse'), 503],
    ['HTML-доска', () => board('ats-trinethire-1234-acme'), 403],
    ['Coveto', () => board('ats-coveto-k1234'), 403],
    ['Darwinbox', () => board('ats-darwinbox-acme.darwinbox.in'), 403],
    ['Bayt', () => registered('src-bayt'), 403],
  ])('%s: один запрос и ошибка с кодом площадки', async (_name, source, status) => {
    const asked = answerAll(status, CHALLENGE);

    await expect(fetcher()(source())).rejects.toThrow(`vacancy_source_unreachable: ${status}`);
    expect(asked).toHaveLength(1);
  });

  it('406 с капчей: один запрос и ошибка', async () => {
    const asked = answerAll(406, 'recaptcha required');

    await expect(fetcher()(registered('src-themuse'))).rejects.toThrow(
      'vacancy_source_unreachable: 406',
    );
    expect(asked).toHaveLength(1);
  });

  it.each([
    ['общее чтение JSON', () => registered('src-themuse')],
    ['HTML-доска', () => board('ats-trinethire-1234-acme')],
  ])('%s: обычный 404 со словом cloudflare остаётся 404', async (_name, source) => {
    answerAll(404, '<html><title>Not found</title><p>Protected by cloudflare</p></html>');

    await expect(fetcher()(source())).rejects.toMatchObject({ statusCode: 404 });
  });

  it.each([
    ['общее чтение JSON', () => registered('src-themuse')],
    ['HTML-доска', () => board('ats-trinethire-1234-acme')],
    ['Coveto', () => board('ats-coveto-k1234')],
  ])('%s: страница Cloudflare с кодом 404 — отказ, а не «не найдено»', async (_name, source) => {
    answerAll(404, '<html><title>Attention Required! | Cloudflare</title></html>');

    await expect(fetcher()(source())).rejects.toMatchObject({ statusCode: 403 });
  });

  it.each([
    ['общее чтение JSON', () => registered('src-themuse')],
    ['HTML-доска', () => board('ats-trinethire-1234-acme')],
    ['Coveto', () => board('ats-coveto-k1234')],
    ['Darwinbox', () => board('ats-darwinbox-acme.darwinbox.in')],
    ['Bayt', () => registered('src-bayt')],
  ])('%s: страница проверки с кодом 200 — ошибка, а не пустой список', async (_name, source) => {
    const asked = answerAll(200, CHALLENGE);

    await expect(fetcher()(source())).rejects.toThrow();
    expect(asked).toHaveLength(1);
  });

  it('обычная страница Bayt за Cloudflare читается как страница, а не как отказ', async () => {
    const card = `<li data-js-job="101"><h2><a href="/en/jobs/101/">Developer</a></h2>
      <b class="jb-company">Gulf Tech</b><span class="jb-loc">Dubai</span></li>`;
    const script =
      '<p>Защищено Cloudflare</p><script src="/cdn-cgi/challenge-platform/scripts/jsd/main.js"></script>';
    vi.stubGlobal('fetch', async (url: string | URL) => {
      const list = String(url).includes('page=2')
        ? '<div id="search_results"><title>Bayt</title>No jobs</div>'
        : `<ul>${card}</ul>`;
      return new Response(`${list}${script}`, { status: 200 });
    });

    const reading = (await fetcher()(registered('src-bayt'))) as Extract<
      SourceReading,
      { vacancies: unknown }
    >;

    expect(reading.vacancies.map((item) => item.title)).toEqual(['Developer']);
  });

  it.each([
    ['viterbit', 'acme'],
    ['darwinbox', 'acme.darwinbox.in'],
  ])('поиск досок, %s: отказ остаётся отказом', async (provider, slug) => {
    const stray = answerAll(200, '{}');
    let asked = 0;
    const refused = (async () => {
      asked += 1;
      return new Response(CHALLENGE, { status: 403 });
    }) as typeof fetch;

    const found = await boardJobs({ provider, slug } as Parameters<typeof boardJobs>[0], refused);

    expect(found).toBe(-1);
    expect(asked).toBe(1);
    expect(stray).toEqual([]);
  });
});
