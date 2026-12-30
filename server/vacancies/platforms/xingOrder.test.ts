import { describe, expect, it } from 'vitest';
import type { FeedClient } from '../freehire/feedClient';
import { xingPlan } from './sitemapPlatforms';

const ROOT = 'https://www.xing.com/jobs/sitemap.xml.gz';
const file = (n: number) => `https://www.xing.com/jobs/${n}-sitemap.xml.gz`;
const job = (id: number) => `https://www.xing.com/jobs/berlin-koch-${id}`;

const client = (body: string) =>
  ({ getBytes: async () => Buffer.from(body) }) as unknown as FeedClient;

describe('XING читается со свежих: файл 1 карты держит самые старые вакансии', () => {
  it('из индекса первым берётся последний файл', async () => {
    const index = `<sitemapindex>${[1, 2, 10]
      .map((n) => `<sitemap><loc>${file(n)}</loc></sitemap>`)
      .join('')}</sitemapindex>`;
    const read = await xingPlan.readPage(client(index), ROOT, 0);
    // Стек обхода читается с конца.
    expect(read.children?.at(-1)).toBe(file(10));
  });

  it('внутри файла первым идёт больший номер', async () => {
    const urls = [101, 300, 205].map((id) => `<url><loc>${job(id)}</loc></url>`).join('');
    const read = await xingPlan.readPage(client(`<urlset>${urls}</urlset>`), file(10), 0);
    expect(read.items.map((item) => xingPlan.idOf(item))).toEqual(['300', '205', '101']);
  });
});
