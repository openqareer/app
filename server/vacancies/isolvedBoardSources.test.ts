import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { atsBoardSource } from './atsBoardSources';
import type { FeedClient } from './freehire/feedClient';
import { fetchIsolvedBoard, type IsolvedProvider } from './isolvedBoardSources';
import { UNKNOWN_PUBLISHED_AT } from './jsonVacancyRecord';
import { pacedPlatformOf } from './pacedPlatforms';
import { HOST_RATE_LIMIT_PAUSE_MS } from './syncWave';

/** Настоящие ответы площадок, 22.12.2026, без персональных данных. */
const fixture = (name: string): string =>
  readFileSync(fileURLToPath(new URL(`./fixtures/isolved/${name}`, import.meta.url)), 'utf8');

const source = (provider: IsolvedProvider, board: string) =>
  atsBoardSource({
    company: 'Employer',
    provider,
    board,
    jobs: 0,
    observedAt: '2026-12-22T00:00:00.000Z',
    lists: [],
  });

const sitemap = (host: string, ids: readonly number[]): string =>
  `<?xml version='1.0' encoding='UTF-8'?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
  [
    `https://${host}/jobs/`,
    ...ids.map((id) => `https://${host}/jobs/${id}.html`),
    `https://${host}/jobsandemployment/location/state/California/1/`,
  ]
    .map((url) => `<url><loc>${url}</loc></url>`)
    .join('') +
  '</urlset>';

interface Fake {
  readonly client: FeedClient;
  readonly asked: string[];
}

function fakeClient(answer: (url: string) => string | Error): Fake {
  const asked: string[] = [];
  const getText = async (url: string): Promise<string> => {
    asked.push(url);
    const body = answer(url);
    if (body instanceof Error) throw body;
    return body;
  };
  return { asked, client: { getText } as unknown as FeedClient };
}

const status = (code: number): Error =>
  Object.assign(new Error(`vacancy_source_unreachable: ${code}`), { statusCode: code });

const read = (
  provider: IsolvedProvider,
  board: string,
  fake: Fake,
  known: (id: string) => UnifiedVacancy | undefined = () => undefined,
) =>
  fetchIsolvedBoard(source(provider, board), provider, board, {
    client: fake.client,
    pace: async () => {},
    pauses: new Map(),
    getKnownVacancy: known,
  });

const page = fixture('applicantpro-job.html');
const anyPage = (map: string) => (url: string) => (url.endsWith('/sitemap.xml') ? map : page);

describe('B910: ApplicantPro и isolved Hire', () => {
  it.each([
    ['applicantpro', 'crosslinkconsulting', 'Business Development Representative', 'Augusta', '2026-09-10', 2],
    ['isolvedhire', 'coastalpayroll', 'HCM Sales Consultant | Account Executive', 'Irvine', '2026-06-24', 4],
  ] as const)(
    '%s: вакансии из карты сайта с названием, текстом, датой и местом',
    async (provider, board, title, city, date, links) => {
      const fake = fakeClient((url) =>
        url.endsWith('/sitemap.xml')
          ? fixture(`${provider}-sitemap.xml`)
          : fixture(`${provider}-job.html`),
      );
      const reading = await read(provider, board, fake);

      expect(fake.asked[0]).toBe(`https://${board}.${provider}.com/sitemap.xml`);
      expect(fake.asked).toHaveLength(1 + links);
      expect(reading.partial).toBe(false);
      expect(reading.vacancies).toHaveLength(links);
      const [vacancy] = reading.vacancies;
      expect(vacancy?.title).toBe(title);
      expect(vacancy?.company).toBe('Employer');
      expect(vacancy?.location).toContain(city);
      expect(vacancy?.publishedAt.slice(0, 10)).toBe(date);
      expect(vacancy?.fullDescription?.length).toBeGreaterThan(300);
      expect(vacancy?.fullDescription).not.toMatch(/<\/?[a-z][^>]*>/i);
      expect(vacancy?.url).toMatch(new RegExp(`^https://${board}\\.${provider}\\.com/jobs/\\d+\\.html$`));
      expect(vacancy?.id).toMatch(new RegExp(`^ats-${provider}-${board}:\\d+$`));
    },
  );

  it('площадка не назвала дату: вакансия не выдаётся за сегодняшнюю', async () => {
    const undated = page.replace(/datePosted/g, 'dateRemoved');
    const fake = fakeClient((url) =>
      url.endsWith('/sitemap.xml') ? sitemap('employer.applicantpro.com', [1]) : undated,
    );

    const reading = await read('applicantpro', 'employer', fake);

    expect(reading.vacancies.map((v) => v.publishedAt)).toEqual([UNKNOWN_PUBLISHED_AT]);
  });

  it('известную вакансию с текстом повторно не читает и отмечает увиденной сейчас', async () => {
    const map = sitemap('acme.applicantpro.com', [1, 2]);
    const first = await read('applicantpro', 'acme', fakeClient(anyPage(map)));
    const stored = first.vacancies.map((vacancy) => ({
      ...vacancy,
      provenance: { ...vacancy.provenance, observedAt: '2026-01-01T00:00:00.000Z' },
    }));
    const again = fakeClient(anyPage(map));
    const reading = await read('applicantpro', 'acme', again, (id) =>
      stored.find((vacancy) => vacancy.id === id),
    );

    expect(again.asked).toEqual(['https://acme.applicantpro.com/sitemap.xml']);
    expect(reading.vacancies).toHaveLength(2);
    expect(reading.partial).toBe(false);
    expect(reading.vacancies.every((v) => v.provenance.observedAt > '2026-12-01')).toBe(true);
    expect(stored[0]?.provenance.observedAt).toBe('2026-01-01T00:00:00.000Z');
  });

  it('доска без вакансий — пустое полное чтение, а не ошибка', async () => {
    const fake = fakeClient(() => sitemap('acme.isolvedhire.com', []));

    await expect(read('isolvedhire', 'acme', fake)).resolves.toEqual({
      vacancies: [],
      partial: false,
    });
  });

  it.each([
    ['страница вместо карты сайта', '<html><body>Unexpected Downtime</body></html>'],
    ['чужая карта сайта', sitemap('other.applicantpro.com', [1])],
  ])('%s — ошибка, а не «вакансий нет»', async (_name, body) => {
    await expect(read('applicantpro', 'acme', fakeClient(() => body))).rejects.toThrow(
      'vacancy_source_payload_unreadable',
    );
  });

  it('закрытая вакансия без разметки пропускается и повторно не запрашивается', async () => {
    const map = sitemap('shut.applicantpro.com', [1, 2]);
    const answer = (url: string) =>
      url.endsWith('/sitemap.xml') ? map : url.endsWith('/1.html') ? fixture('closed-job.html') : page;
    const reading = await read('applicantpro', 'shut', fakeClient(answer));

    expect(reading.vacancies.map((v) => v.id)).toEqual(['ats-applicantpro-shut:2']);
    expect(reading.partial).toBe(false);

    const again = fakeClient(answer);
    await read('applicantpro', 'shut', again);
    expect(again.asked).not.toContain('https://shut.applicantpro.com/jobs/1.html');
  });

  it('ссылки на вакансии в незнакомом виде — ошибка, а не «вакансий нет»', async () => {
    const host = 'acme.applicantpro.com';
    const map = sitemap(host, []).replace(
      '</urlset>',
      `<url><loc>https://${host}/jobs/123-Sales-Rep.html</loc></url></urlset>`,
    );

    await expect(read('applicantpro', 'acme', fakeClient(() => map))).rejects.toThrow(
      'vacancy_source_payload_unreadable',
    );
  });

  it('за один опрос читает не больше 25 новых страниц и называет чтение частичным', async () => {
    const ids = Array.from({ length: 30 }, (_, index) => index + 1);
    const fake = fakeClient(anyPage(sitemap('acme.applicantpro.com', ids)));
    const reading = await read('applicantpro', 'acme', fake);

    expect(fake.asked).toHaveLength(26);
    expect(reading.vacancies).toHaveLength(25);
    expect(reading.partial).toBe(true);
  });

  it.each([403, 429])('после ответа %i на странице вакансии остальные не запрашивает', async (code) => {
    const map = sitemap('acme.applicantpro.com', [1, 2, 3, 4]);
    let pages = 0;
    const fake = fakeClient((url) => {
      if (url.endsWith('/sitemap.xml')) return map;
      pages += 1;
      return pages === 1 ? page : status(code);
    });
    const reading = await read('applicantpro', 'acme', fake);

    expect(fake.asked).toHaveLength(3);
    expect(reading.vacancies).toHaveLength(1);
    expect(reading.partial).toBe(true);
  });

  it('после 429 не спрашивает и другие доски той же площадки, пока не пройдёт пауза', async () => {
    let time = Date.parse('2026-12-22T00:00:00.000Z');
    const pauses = new Map<IsolvedProvider, number>();
    const asked: string[] = [];
    const client = {
      getText: async (url: string) => {
        asked.push(url);
        if (url.includes('first.')) throw status(429);
        return sitemap(new URL(url).host, []);
      },
    } as unknown as FeedClient;
    const poll = (board: string) =>
      fetchIsolvedBoard(source('isolvedhire', board), 'isolvedhire', board, {
        client,
        pace: async () => {},
        pauses,
        now: () => time,
      });

    await expect(poll('first')).rejects.toThrow('429');
    await expect(poll('second')).rejects.toThrow('429');
    expect(asked).toHaveLength(1);

    time += HOST_RATE_LIMIT_PAUSE_MS;
    await expect(poll('second')).resolves.toEqual({ vacancies: [], partial: false });
    expect(asked).toHaveLength(2);
  });

  it('когда не прочиталась ни одна страница, опрос считается неудачным', async () => {
    const map = sitemap('acme.applicantpro.com', [1, 2]);
    const fake = fakeClient((url) => (url.endsWith('/sitemap.xml') ? map : status(503)));

    await expect(read('applicantpro', 'acme', fake)).rejects.toThrow('503');
  });

  it('перед каждым запросом ждёт очереди площадки', async () => {
    const paced: string[] = [];
    const fake = fakeClient(anyPage(sitemap('acme.applicantpro.com', [1, 2])));
    await fetchIsolvedBoard(source('applicantpro', 'acme'), 'applicantpro', 'acme', {
      client: fake.client,
      pace: async (url) => void paced.push(url),
    });

    expect(paced).toEqual(fake.asked);
  });

  it('поддомены обеих площадок считаются одной очередью', () => {
    expect(pacedPlatformOf('https://acme.applicantpro.com/sitemap.xml')).toBe('applicantpro.com');
    expect(pacedPlatformOf('https://other.isolvedhire.com/jobs/1.html')).toBe('isolvedhire.com');
  });

  it('не принимает имя доски, меняющее адрес запроса', async () => {
    const fake = fakeClient(() => '');
    const bad = fetchIsolvedBoard(
      source('applicantpro', 'acme'),
      'applicantpro',
      'evil.example/x',
      { client: fake.client, pace: async () => {} },
    );

    await expect(bad).rejects.toThrow('invalid board');
    expect(fake.asked).toHaveLength(0);
  });
});

describe('B910: опрос площадки доходит до нового читателя', () => {
  it('сбой площадки не повторяет запрос мимо очереди', async () => {
    const { buildMultiSourceFetcher } = await import('./multiSourceFetcher');
    const asked: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input instanceof Request ? input.url : input);
      if (url.endsWith('/robots.txt')) return new Response('', { status: 404 });
      asked.push(url);
      return new Response('', { status: 503 });
    });
    const fetcher = buildMultiSourceFetcher(vi.fn() as never, vi.fn() as never);

    await expect(fetcher(source('isolvedhire', 'down'))).rejects.toThrow('503');
    expect(asked).toEqual(['https://down.isolvedhire.com/sitemap.xml']);
    vi.restoreAllMocks();
  }, 20_000);

  it('сборщик не разбирает карту сайта как JSON', async () => {
    const { buildMultiSourceFetcher } = await import('./multiSourceFetcher');
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input instanceof Request ? input.url : input);
      return url.endsWith('/robots.txt')
        ? new Response('', { status: 404 })
        : new Response(sitemap('acme.applicantpro.com', []), {
            headers: { 'content-type': 'text/xml' },
          });
    });
    // Поиск hh и Remotive этой площадке не нужны.
    const fetcher = buildMultiSourceFetcher(vi.fn() as never, vi.fn() as never);

    await expect(fetcher(source('applicantpro', 'acme'))).resolves.toEqual({
      vacancies: [],
      partial: false,
    });
    vi.restoreAllMocks();
  });
});
