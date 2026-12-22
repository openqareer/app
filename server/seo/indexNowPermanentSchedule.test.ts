import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SITE_ORIGIN } from '../../shared/siteOrigin';
import { schedulePermanentIndexNow } from './indexNowPermanentSchedule';
import { permanentSitemapUrls, type SitemapUrl } from './sitemapXml';

// B916: постоянные страницы уходят в IndexNow сами, не дожидаясь ~20-минутной сборки карты каталога.
const KEY = 'a1b2c3d4e5f6a7b8';
const MINUTE = 60_000;
const opened: DatabaseSync[] = [];
const stops: Array<() => void> = [];

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  for (const db of opened.splice(0)) db.close();
  vi.useRealTimers();
});

function setup(initial: SitemapUrl[], status = 202) {
  const database = new DatabaseSync(':memory:');
  opened.push(database);
  const site = { urls: initial, status };
  const submitted: string[][] = [];
  const fetcher = vi.fn(async (_endpoint: unknown, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as { urlList: string[] };
    if (site.status < 300) submitted.push(body.urlList);
    return new Response(null, { status: site.status });
  }) as unknown as typeof fetch & ReturnType<typeof vi.fn>;
  const log = { info: vi.fn(), error: vi.fn() };
  const start = (key: string | undefined = KEY) =>
    stops.push(schedulePermanentIndexNow(database, log, { key, fetcher, urls: () => site.urls }));
  const sentPaths = () =>
    [...new Set(submitted.flat())].map((url) => url.replace(SITE_ORIGIN, '')).sort();
  const stored = () =>
    (
      database.prepare('SELECT url FROM catalog_indexnow_sent ORDER BY url').all() as {
        url: string;
      }[]
    ).map((row) => row.url.replace(SITE_ORIGIN, ''));
  return { database, site, submitted, fetcher, log, start, sentPaths, stored };
}

const page = (path: string, lastmod?: string) => ({ path, ...(lastmod ? { lastmod } : {}) });

describe('IndexNow постоянных страниц', () => {
  it('в первые минуты после старта отправляет неотправленное и не трогает записи каталога', async () => {
    const world = setup([page('/blog/a', '2026-12-22'), page('/en/blog/a')]);
    world.database.exec(
      `CREATE TABLE catalog_indexnow_sent (url TEXT PRIMARY KEY, lastmod TEXT) STRICT;
       INSERT INTO catalog_indexnow_sent VALUES ('${SITE_ORIGIN}/vacancies/job/x', '2026-12-01')`,
    );
    world.start();

    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(world.fetcher).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2 * MINUTE);

    expect(world.sentPaths()).toEqual(['/blog/a', '/en/blog/a']);
    expect(world.stored()).toEqual(['/blog/a', '/en/blog/a', '/vacancies/job/x']);
  });

  it('проверяет и без перезапуска: уходит только новая и изменённая страница', async () => {
    const world = setup([page('/blog/a', '2026-12-21'), page('/en/blog/a')]);
    world.start();
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    world.submitted.length = 0;

    world.site.urls = [page('/blog/a', '2026-12-22'), page('/en/blog/a'), page('/blog/b')];
    await vi.advanceTimersByTimeAsync(10 * MINUTE);

    expect(world.sentPaths()).toEqual(['/blog/a', '/blog/b']);
    world.submitted.length = 0;
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    expect(world.submitted).toEqual([]);
  });

  it('после отказа повторяет через час, а не на каждом проходе', async () => {
    const world = setup([page('/blog/a')], 429);
    world.start();
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    const calls = world.fetcher.mock.calls.length;
    expect(calls).toBeGreaterThan(0);

    world.site.status = 202;
    await vi.advanceTimersByTimeAsync(30 * MINUTE);
    expect(world.fetcher.mock.calls.length).toBe(calls);
    await vi.advanceTimersByTimeAsync(31 * MINUTE);

    expect(world.sentPaths()).toEqual(['/blog/a']);
  });

  it('без ключа ничего не читает и не отправляет', async () => {
    const world = setup([page('/blog/a')]);
    world.start('');
    await vi.advanceTimersByTimeAsync(60 * MINUTE);

    expect(world.fetcher).not.toHaveBeenCalled();
  });

  it('сбой чтения списка страниц пишется в журнал и не останавливает проверки', async () => {
    const world = setup([page('/blog/a')]);
    let broken = true;
    stops.push(
      schedulePermanentIndexNow(world.database, world.log, {
        key: KEY,
        fetcher: world.fetcher,
        urls: () => {
          if (broken) throw new Error('no file');
          return world.site.urls;
        },
      }),
    );
    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    expect(world.log.error).toHaveBeenCalledWith(
      { errorName: 'Error' },
      'indexnow-permanent-failed',
    );

    broken = false;
    await vi.advanceTimersByTimeAsync(61 * MINUTE);

    expect(world.sentPaths()).toEqual(['/blog/a']);
  });
});

describe('список постоянных адресов', () => {
  it('переведённые страницы есть, страниц с датой из каталога нет', () => {
    const paths = permanentSitemapUrls().map((url) => url.path);

    expect(paths.filter((path) => path.startsWith('/en')).length).toBeGreaterThan(20);
    expect(paths).not.toContain('/vacancies');
    expect(new Set(paths).size).toBe(paths.length);
  });
});
