import { describe, expect, it } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { extractSemanticHtmlJobs, mapRawJobsToUnified } from './genericCorporateSiteAdapter';
import { fromLooseDate, UNREADABLE } from './jsonVacancyRecord';
import { isPartialReading, markPartialReading } from './partialReading';
import {
  coveredByFeed,
  readTeamtailorBoard,
  readTeamtailorFeed,
  teamtailorFeedUrl,
  type TeamtailorFeedIo,
} from './teamtailorFeed';

const HOST = 'https://jobs.acme.example';
const FEED = `${HOST}/jobs.rss`;
const AT = '2026-12-22T01:00:00.000Z';
const source = { id: 'src-company-site-acme', name: 'Acme' } as VacancySourceConfig;
const link = (n: number, prefix = '') => `${HOST}${prefix}/jobs/${8_000_000 + n}-engineer-${n}`;
const idOf = (url: string) => url.replace(/[^a-zA-Z0-9_-]/g, '_').slice(-40);

const item = (n: number, url = link(n)) =>
  `<item><title>Engineer ${n}</title><description>&lt;p&gt;Full text ${n}&lt;/p&gt;</description>` +
  `<pubDate>Mon, 21 Dec 2026 18:08:48 +0100</pubDate><link>${url}</link><guid>g-${n}</guid></item>`;
const rss = (items: string[]) =>
  `<rss version="2.0" xmlns:tt="https://teamtailor.com/locations"><channel>${items.join('')}</channel></rss>\n`;
const range = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => from + i);

function io(pages: Record<string, string>, over: Partial<TeamtailorFeedIo> = {}) {
  const asked: string[] = [];
  const waits: number[] = [];
  const value: TeamtailorFeedIo = {
    get: (url) => {
      asked.push(url);
      return Promise.resolve(pages[url] ?? '');
    },
    robots: () => Promise.resolve({ verdict: 'allowed', crawlDelaySeconds: null }),
    sleep: (ms) => {
      waits.push(ms);
      return Promise.resolve();
    },
    ...over,
  };
  return { asked, waits, value };
}

const read = (value: TeamtailorFeedIo) => readTeamtailorFeed(FEED, source, AT, idOf, value);

describe('B886: лента Teamtailor на сайте компании', () => {
  it('вакансия из ленты получает номер, который ей дала страница списка', async () => {
    const html = `<img src="https://images.teamtailor-cdn.com/x"><a href="${link(1)}">Engineer 1</a>`;
    const jobs = extractSemanticHtmlJobs(html, `${HOST}/jobs`);
    const [listed] = mapRawJobsToUnified(jobs, source, AT);
    expect(teamtailorFeedUrl(html, jobs)).toBe(FEED);

    const feed = await read(io({ [FEED]: rss([item(1)]) }).value);
    expect(feed?.vacancies[0]).toMatchObject({
      id: listed!.id,
      fingerprint: listed!.fingerprint,
      company: listed!.company,
      url: listed!.url,
      description: 'Full text 1',
      publishedAt: '2026-12-21T17:08:48.000Z',
      provenance: { sourceId: source.id, externalId: listed!.provenance.externalId },
    });
  });

  it('вакансии с одинаковым длинным названием не затирают друг друга', async () => {
    const slug = 'promotor-a-de-productos-de-sonido-campana-de-navidad';
    const urls = [8929069, 8756038, 8841869].map((n) => `${HOST}/jobs/${n}-${slug}`);
    const feed = await read(io({ [FEED]: rss(urls.map((url, n) => item(n, url))) }).value);
    const ids = new Map(feed!.vacancies.map((vacancy) => [vacancy.url, vacancy.id]));
    const short = `${source.id}:${idOf(urls[1]!)}`;
    expect(ids.get(urls[1]!)).toBe(short);
    expect(ids.get(urls[2]!)).toBe(`${source.id}:8841869_${idOf(urls[2]!)}`);
    expect(new Set(ids.values()).size).toBe(3);
  });

  it('лента длиннее ста вакансий читается до конца, с паузой между страницами', async () => {
    const net = io({
      [FEED]: rss(range(0, 100).map((n) => item(n))),
      [`${FEED}?offset=100`]: rss(range(100, 130).map((n) => item(n))),
    });
    const feed = await read(net.value);
    expect(feed?.vacancies).toHaveLength(130);
    expect(feed?.partial).toBe(false);
    expect(net.asked).toEqual([FEED, `${FEED}?offset=100`]);
    expect(net.waits).toEqual([1_000]);
  });

  it('оборванная лента, отказ на второй странице и предел страниц дают неполное чтение', async () => {
    const full = rss(range(0, 100).map((n) => item(n)));
    const cut = await read(
      io({ [FEED]: rss([item(1), item(2)]).replace('</channel></rss>', '<item><title>Eng') }).value,
    );
    expect(cut).toMatchObject({ partial: true });
    expect(cut?.vacancies).toHaveLength(2);

    const refused = await read(io({ [FEED]: full }).value);
    expect(refused).toMatchObject({ partial: true });
    expect(refused?.vacancies).toHaveLength(100);

    let page = 0;
    const endless = io(
      {},
      {
        get: () => {
          page += 1;
          return Promise.resolve(rss(range(page * 100, page * 100 + 100).map((n) => item(n))));
        },
      },
    );
    expect(await read(endless.value)).toMatchObject({ partial: true });
    expect(page).toBe(20);
  });

  it('сайт не понимает offset и повторяет ту же сотню: чтение неполное', async () => {
    const same = rss(range(0, 100).map((n) => item(n)));
    const net = io({ [FEED]: same, [`${FEED}?offset=100`]: same });
    const feed = await read(net.value);
    expect(feed).toMatchObject({ partial: true });
    expect(feed?.vacancies).toHaveLength(100);
    expect(net.asked).toHaveLength(2);
  });

  it('ровно сто вакансий и пустая вторая страница: чтение полное', async () => {
    const net = io({
      [FEED]: rss(range(0, 100).map((n) => item(n))),
      [`${FEED}?offset=100`]: rss([]),
    });
    expect(await read(net.value)).toMatchObject({ partial: false });
  });

  it('robots.txt закрывает ленту: она не запрашивается; долгая пауза обрывает чтение', async () => {
    const closed = io(
      { [FEED]: rss([item(1)]) },
      { robots: () => Promise.resolve({ verdict: 'disallowed', crawlDelaySeconds: null }) },
    );
    expect(await read(closed.value)).toBeNull();
    expect(closed.asked).toEqual([]);

    const slow = io(
      { [FEED]: rss(range(0, 100).map((n) => item(n))) },
      { robots: () => Promise.resolve({ verdict: 'allowed', crawlDelaySeconds: 60 }) },
    );
    expect(await read(slow.value)).toMatchObject({ partial: true });
    expect(slow.asked).toEqual([FEED]);
  });

  it('пустая лента, чужой ответ и ссылки на другом адресе оставляют чтение страницы', async () => {
    expect(await read(io({ [FEED]: rss([]) }).value)).toBeNull();
    expect(await read(io({ [FEED]: '<html></html>' }).value)).toBeNull();
    const foreign = item(1, 'https://acme.teamtailor.com/jobs/8000001-engineer-1');
    expect(await read(io({ [FEED]: rss([foreign]) }).value)).toBeNull();
  });

  it('раздел на другом языке получает свою ленту, прочитанный раздел второй раз не открывается', () => {
    const html = `teamtailor <a href="${link(1, '/pt')}">Engenheiro 1</a>`;
    const jobs = extractSemanticHtmlJobs(html, `${HOST}/pt/jobs`);
    expect(teamtailorFeedUrl(html, jobs)).toBe(`${HOST}/pt/jobs.rss`);
    expect(teamtailorFeedUrl('<p>другой сайт</p>', jobs)).toBeNull();
    expect(coveredByFeed(link(5), [FEED])).toBe(true);
    expect(coveredByFeed(`${HOST}/jobs`, [FEED])).toBe(true);
    expect(coveredByFeed(`${HOST}/pt/jobs`, [FEED])).toBe(false);
    expect(coveredByFeed(`${HOST}/jobs-abroad`, [FEED])).toBe(false);
  });

  it('кнопка «Показать ещё» не становится вакансией', () => {
    const html =
      `<a href="${link(1)}">Engineer 1</a>` +
      `<a href="${HOST}/jobs/show_more?page=2">Show 20 more</a>` +
      `<a href="${HOST}/jobs/load-more">Visa 20 till</a>` +
      `<a href="${HOST}/jobs/8000009-show-more-care-nurse">Show More Care Nurse</a>`;
    const titles = extractSemanticHtmlJobs(html, `${HOST}/jobs`).map((job) => job.title);
    expect(titles).toEqual(['Engineer 1', 'Show More Care Nurse']);
  });

  it('пометка неполного чтения переживает отбор вакансий', async () => {
    const feed = await read(io({ [FEED]: rss([item(1), item(2)]) }).value);
    expect(isPartialReading(feed!.vacancies)).toBe(false);
    markPartialReading(feed!.vacancies);
    expect(isPartialReading(feed!.vacancies.slice(1))).toBe(true);
  });

  it('дата RSS читается вместе с поясом, прежние формы не меняются', () => {
    expect(fromLooseDate('Mon, 21 Dec 2026 18:08:48 +0100')).toBe('2026-12-21T17:08:48.000Z');
    expect(fromLooseDate('Tue, 01 Dec 2026 10:00:00 GMT')).toBe('2026-12-01T10:00:00.000Z');
    expect(fromLooseDate('2026-07-31 22:26:40 UTC')).toBe('2026-07-31T22:26:40.000Z');
    expect(fromLooseDate('вчера')).toBe('1970-01-01T00:00:00.000Z');
  });
});

describe('B886: отдельная доска Teamtailor', () => {
  const board = { id: 'ats-teamtailor-acme', name: 'Acme' };
  const url = 'https://acme.teamtailor.com/jobs.rss';
  const boardItem = (n: number) => item(n, `https://acme.teamtailor.com/jobs/${8_000_000 + n}-e`);
  const pages: Record<string, string> = {
    [url]: rss(range(0, 100).map(boardItem)),
    [`${url}?offset=100`]: rss(range(100, 140).map(boardItem)),
  };

  it('читается дальше первой сотни, номера вакансий прежние', async () => {
    const net = io(pages);
    const reading = await readTeamtailorBoard(url, board, net.value);
    expect(Array.isArray(reading)).toBe(true);
    const vacancies = reading as Exclude<typeof reading, { partial: true }>;
    expect(vacancies).toHaveLength(140);
    expect(vacancies[139]).toMatchObject({
      id: 'ats-teamtailor-acme:g-139',
      company: 'Acme',
      publishedAt: '2026-12-21T17:08:48.000Z',
    });
    expect(net.waits).toEqual([1_000]);
  });

  it('отказ второй страницы — неполное чтение, отказ первой уходит планировщику', async () => {
    const failing =
      (bad: string): TeamtailorFeedIo['get'] =>
      (asked) =>
        asked === bad ? Promise.reject(new Error('429')) : Promise.resolve(pages[asked] ?? '');
    const second = io({}, { get: failing(`${url}?offset=100`) });
    expect(await readTeamtailorBoard(url, board, second.value)).toMatchObject({ partial: true });
    const first = io({}, { get: failing(url) });
    await expect(readTeamtailorBoard(url, board, first.value)).rejects.toThrow('429');
  });

  it('доска агентства на шесть тысяч вакансий читается целиком', async () => {
    const big = io(
      {},
      {
        get: (asked) => {
          const from = Number(new URL(asked).searchParams.get('offset') ?? 0);
          return Promise.resolve(rss(range(from, Math.min(from + 100, 6_050)).map(boardItem)));
        },
      },
    );
    expect(await readTeamtailorBoard(url, board, big.value)).toHaveLength(6_050);
  });

  it('пустая лента — ноль вакансий, чужой ответ — ошибка чтения', async () => {
    expect(await readTeamtailorBoard(url, board, io({ [url]: rss([]) }).value)).toEqual([]);
    const page = io({ [url]: '<html></html>' });
    await expect(readTeamtailorBoard(url, board, page.value)).rejects.toThrow(UNREADABLE);
  });
});
