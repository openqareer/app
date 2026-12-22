import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';

const net = vi.hoisted(() => ({ pages: {} as Record<string, string>, asked: [] as string[] }));

vi.mock('../connectors/publicHost', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../connectors/publicHost')>()),
  resolvesPublic: async () => true,
}));
vi.mock('../connectors/publicFetch', () => {
  const answer = async (input: string | URL) => {
    const url = String(input);
    net.asked.push(url);
    const body = net.pages[url];
    return new Response(body ?? 'нет', { status: body === undefined ? 404 : 200 });
  };
  return { publicFetch: answer, publicWebFetch: answer };
});

const { fetchGenericCorporateVacancies } = await import('./genericCorporateSiteAdapter');
const { isPartialReading } = await import('./partialReading');

/** У каждого теста свой сайт: правила обхода хранятся по адресу сутки. */
let host = '';
let count = 0;
const link = (n: number) => `${host}/jobs/${8_000_000 + n}-engineer-${n}`;
const list = () =>
  `<img src="https://images.teamtailor-cdn.com/x">` +
  `<a href="${link(1)}">Engineer 1</a><a href="${link(2)}">Engineer 2</a>` +
  `<a href="${host}/jobs/show_more?page=2">Show 20 more</a>`;
const rss = (numbers: number[]) =>
  `<rss xmlns:tt="https://teamtailor.com/locations"><channel>${numbers
    .map(
      (n) =>
        `<item><title>Engineer ${n}</title><description>Full text ${n}</description>` +
        `<pubDate>Mon, 21 Dec 2026 18:08:48 +0100</pubDate><link>${link(n)}</link></item>`,
    )
    .join('')}</channel></rss>`;
const read = () =>
  fetchGenericCorporateVacancies({
    id: 'src-company-site-acme',
    name: 'Acme',
    type: 'career_site',
    targetUrl: `${host}/jobs`,
  } as VacancySourceConfig);

beforeEach(() => {
  count += 1;
  host = `https://jobs${count}.acme-feed.com`;
  net.asked = [];
});

describe('B886: обход сайта компании на Teamtailor', () => {
  it('берёт вакансии из ленты и не открывает страницы, которые она закрыла', async () => {
    net.pages = { [`${host}/jobs`]: list(), [`${host}/jobs.rss`]: rss([1, 2, 3]) };
    const found = await read();
    expect(found.map((vacancy) => vacancy.description).sort()).toEqual([
      'Full text 1',
      'Full text 2',
      'Full text 3',
    ]);
    expect(isPartialReading(found)).toBe(false);
    expect(net.asked).toEqual([`${host}/jobs`, `${host}/robots.txt`, `${host}/jobs.rss`]);
  });

  it('без ленты остаётся список со страницы, помеченный неполным, и без кнопки', async () => {
    net.pages = { [`${host}/jobs`]: list() };
    const found = await read();
    expect(found.map((vacancy) => vacancy.title)).toEqual(['Engineer 1', 'Engineer 2']);
    expect(isPartialReading(found)).toBe(true);
  });

  it('лента, закрытая в robots.txt, не запрашивается', async () => {
    net.pages = {
      [`${host}/jobs`]: list(),
      [`${host}/robots.txt`]: 'User-agent: *\nDisallow: /jobs.rss',
      [`${host}/jobs.rss`]: rss([1, 2, 3]),
    };
    const found = await read();
    expect(found).toHaveLength(2);
    expect(net.asked).not.toContain(`${host}/jobs.rss`);
  });
});
