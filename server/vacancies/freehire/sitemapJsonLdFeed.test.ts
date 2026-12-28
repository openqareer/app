import { gzipSync } from 'node:zlib';
import { beforeEach, describe, expect, it } from 'vitest';
import { heapAfterGc } from '../../testHelpers/heapAfterGc';
import { createFeedClient, resetFeedHostBackoff } from './feedClient';
import { readJsonLdPostings } from './jsonLdPosting';
import {
  listSitemapBoard,
  readSitemap,
  resetSitemapCache,
  type SitemapBoard,
} from './sitemapJsonLdFeed';

const page = (ld: unknown) =>
  `<html><script type="application/ld+json">${JSON.stringify(ld)}</script></html>`;

const posting = (title: string) => ({
  '@type': 'JobPosting',
  title,
  hiringOrganization: { name: 'Acme' },
  datePosted: '2026-11-01',
  description: '<p>Python</p>',
  jobLocation: { address: { addressLocality: 'Москва', addressCountry: 'RU' } },
});

const board: SitemapBoard = {
  id: 'acme',
  name: 'Acme',
  company: 'Acme fallback',
  market: 'Россия',
  sitemapUrl: 'https://jobs.acme.ru/sitemap.xml',
  vacancyPattern: /\/vacancy\/(\d+)$/,
  maxNewPerSync: 2,
};

function site(files: Record<string, string | Uint8Array>, calls: string[] = []) {
  return createFeedClient({
    fetchImpl: (async (input: string | URL | Request) => {
      const url = String(input);
      calls.push(url);
      const body = files[url];
      return body === undefined
        ? new Response('', { status: 404 })
        : new Response(typeof body === 'string' ? body : Buffer.from(body));
    }) as typeof fetch,
    sleep: async () => {},
  });
}

const ctx = { observedAt: '2026-11-10T00:00:00.000Z', sourceName: 'Acme' };

beforeEach(() => {
  resetSitemapCache();
  resetFeedHostBackoff();
});

describe('readJsonLdPostings', () => {
  it('finds a posting at top level, in an array, in @graph and under mainEntity', () => {
    const html = [
      page(posting('A')),
      page([{ '@type': 'Organization' }, posting('B')]),
      page({ '@graph': [posting('C')] }),
      page({ '@type': 'WebPage', mainEntity: posting('D') }),
      '<script type="application/ld+json">{broken</script>',
    ].join('');
    expect(readJsonLdPostings(html).map((p) => p.title)).toEqual(['A', 'B', 'C', 'D']);
    expect(readJsonLdPostings(page(posting('A')))[0]).toMatchObject({
      company: 'Acme',
      location: 'Москва, RU',
    });
  });
});

describe('readSitemap', () => {
  it('tells an index from a urlset and decodes CDATA and entities', () => {
    expect(
      readSitemap('<sitemapindex><sitemap><loc>https://a/x.xml</loc></sitemap></sitemapindex>'),
    ).toEqual({
      locs: ['https://a/x.xml'],
      isIndex: true,
    });
    expect(
      readSitemap('<urlset><url><loc><![CDATA[https://a/v?x=1&amp;y=2]]></loc></url></urlset>')
        .locs,
    ).toEqual(['https://a/v?x=1&y=2']);
  });
});

describe('listSitemapBoard', () => {
  const files = {
    'https://jobs.acme.ru/sitemap.xml':
      '<sitemapindex><sitemap><loc>https://jobs.acme.ru/s1.xml.gz</loc></sitemap><sitemap><loc>https://evil.example/s.xml</loc></sitemap></sitemapindex>',
    'https://jobs.acme.ru/s1.xml.gz': gzipSync(
      '<urlset><url><loc>https://jobs.acme.ru/vacancy/1</loc></url><url><loc>https://jobs.acme.ru/vacancy/2</loc></url><url><loc>https://jobs.acme.ru/vacancy/3</loc></url><url><loc>https://jobs.acme.ru/about</loc></url></urlset>',
    ),
    'https://jobs.acme.ru/vacancy/1': page(posting('One')),
    'https://jobs.acme.ru/vacancy/2': page(posting('Two')),
    'https://jobs.acme.ru/vacancy/3': page(posting('Three')),
  };

  it('reads at most maxNewPerSync pages, then the rest on the next poll', async () => {
    const calls: string[] = [];
    const client = site(files, calls);
    const first = await listSitemapBoard(client, board, ctx, 'src-fh-acme', () => 0.5);
    expect(first.vacancies).toHaveLength(2);
    expect(first.partial).toBe(true);
    expect(calls.some((u) => u.includes('evil.example'))).toBe(false);
    const second = await listSitemapBoard(client, board, ctx, 'src-fh-acme', () => 0.5);
    expect(second.vacancies.map((v) => v.title).sort()).toEqual(['One', 'Three', 'Two']);
    expect(second.partial).toBe(false);
    expect(second.vacancies[0]).toMatchObject({ company: 'Acme', location: 'Москва, RU' });
  });

  it('B886: срок чтения вышел: прочитанное отдаётся, остаток ждёт следующего опроса', async () => {
    let clock = 0;
    const calls: string[] = [];
    const client = { ...site(files, calls), pause: async () => void (clock += 60_000) };
    const timed = { ...board, maxNewPerSync: 10, maxReadMs: 60_000 };
    const read = () =>
      listSitemapBoard(
        client,
        timed,
        ctx,
        'src-fh-acme',
        () => 0.5,
        () => clock,
      );
    const first = await read();
    expect(first.vacancies).toHaveLength(2);
    expect(first.partial).toBe(true);
    const rest = await read();
    expect(rest.vacancies).toHaveLength(3);
    expect(rest.partial).toBe(false);
    expect(calls.filter((url) => url.includes('/vacancy/'))).toHaveLength(3);
  });

  it('B886: ни одна страница не открылась: это отказ, а не пустая доска', async () => {
    const pages = Object.entries(files).filter(([url]) => !url.includes('/vacancy/'));
    const client = site(Object.fromEntries(pages));
    await expect(listSitemapBoard(client, board, ctx, 'src-fh-acme')).rejects.toThrow(
      'vacancy_source_unreachable',
    );
  });

  it('drops a vacancy that left the sitemap and does not re-read cached pages', async () => {
    const calls: string[] = [];
    await listSitemapBoard(site(files), { ...board, maxNewPerSync: 10 }, ctx, 'src-fh-acme');
    const shrunk = {
      ...files,
      'https://jobs.acme.ru/s1.xml.gz': gzipSync(
        '<urlset><url><loc>https://jobs.acme.ru/vacancy/1</loc></url></urlset>',
      ),
    };
    const reading = await listSitemapBoard(site(shrunk, calls), board, ctx, 'src-fh-acme');
    expect(reading.vacancies.map((v) => v.title)).toEqual(['One']);
    expect(calls.filter((u) => u.includes('/vacancy/'))).toEqual([]);
  });

  it('does not re-read a page without JobPosting on every poll', async () => {
    const calls: string[] = [];
    const noLd = { ...files, 'https://jobs.acme.ru/vacancy/3': '<html>no markup</html>' };
    const wide = { ...board, maxNewPerSync: 10 };
    await listSitemapBoard(site(noLd), wide, ctx, 'src-fh-acme');
    const again = await listSitemapBoard(site(noLd, calls), wide, ctx, 'src-fh-acme');
    expect(again.vacancies).toHaveLength(2);
    expect(again.partial).toBe(false);
    expect(calls.filter((u) => u.includes('/vacancy/'))).toEqual([]);
  });

  it('a sitemap without vacancies is a source failure, not an empty success', async () => {
    const client = site({ 'https://jobs.acme.ru/sitemap.xml': '<urlset></urlset>' });
    await expect(listSitemapBoard(client, board, ctx, 'src-fh-acme')).rejects.toThrow(
      'no vacancies',
    );
  });
});

describe('B916: кэш sitemap-доски', () => {
  it('держит вакансии, а не прочитанные страницы целиком', async () => {
    const pages = 60;
    const navigation = '<div class="nav">menu item</div>\n'.repeat(16_000); // около 0,5 МБ: строки длиннее мегабайта Node держит вне кучи
    const files: Record<string, Uint8Array> = {
      'https://jobs.acme.ru/sitemap.xml': Buffer.from(
        `<urlset>${Array.from({ length: pages }, (_, i) => `<url><loc>https://jobs.acme.ru/vacancy/${i}</loc></url>`).join('')}</urlset>`,
      ),
    };
    for (let i = 0; i < pages; i += 1) {
      files[`https://jobs.acme.ru/vacancy/${i}`] = Buffer.from(
        `<html>${navigation}<div itemscope itemtype="http://schema.org/JobPosting">` +
          `<h1 itemprop="title">Senior Maintenance Engineer ${i}</h1>` +
          '<span itemprop="addressLocality">Johannesburg North</span>' +
          '<span itemprop="description">Plan and run maintenance work.</span></div></html>',
      );
    }
    const wide = { ...board, maxNewPerSync: pages, pageDelayMs: 0 };

    const before = heapAfterGc();
    const reading = await listSitemapBoard(site(files), wide, ctx, 'src-fh-acme');
    const grownMb = (heapAfterGc() - before) / 1024 / 1024;

    expect(reading.vacancies).toHaveLength(pages);
    expect(grownMb).toBeLessThan(10);
  });
});

describe('сжатый кэш карточек', () => {
  const root = 'https://jobs.acme.ru';
  const map = (...ids: number[]) =>
    `<urlset>${ids.map((id) => `<url><loc>${root}/vacancy/${id}</loc></url>`).join('')}</urlset>`;
  const files = (...ids: number[]) => ({
    [`${root}/sitemap.xml`]: map(...ids),
    [`${root}/vacancy/1`]: page(posting('One')),
    [`${root}/vacancy/2`]: page({ ...posting('Two'), jobLocation: undefined }),
  });
  const read = (ids: number[], calls: string[]) =>
    listSitemapBoard(site(files(...ids), calls), { ...board, pageDelayMs: 0 }, ctx, 'ats-acme');
  const byTitle = (listing: Awaited<ReturnType<typeof read>>) =>
    [...listing.vacancies].sort((a, b) => a.title.localeCompare(b.title));

  it('второе чтение отдаёт те же карточки без новых запросов страниц', async () => {
    const first = await read([1, 2], []);
    const calls: string[] = [];

    const second = await read([1, 2], calls);

    expect(byTitle(second)).toStrictEqual(byTitle(first));
    expect(second.partial).toBe(false);
    expect(calls).toEqual([`${root}/sitemap.xml`]);
  });

  it('пропавшая из карты уходит из кэша', async () => {
    await read([1, 2], []);
    await read([1], []);
    const calls: string[] = [];

    await read([1, 2], calls);

    expect(calls).toEqual([`${root}/sitemap.xml`, `${root}/vacancy/2`]);
  });
});
