import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import { createIndexNowNotifier } from './indexNow';
import { holdVacancyCards } from './indexNowCards';

const OTHERS = [
  { path: '/', lastmod: '2026-12-24' },
  { path: '/vacancies', lastmod: '2026-12-24' },
  { path: '/vacancies/product-manager', lastmod: '2026-12-24' },
  { path: '/articles/resume' },
  { path: '/en/pricing' },
];
const CARD = { path: '/vacancies/job/a', lastmod: '2026-12-24' };
const ON = { OPENQAREER_INDEXNOW_CARDS: 'on' };

const logger = () => ({ info: vi.fn(), error: vi.fn() });

function world() {
  const database = new DatabaseSync(':memory:');
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 202 }));
  const notify = createIndexNowNotifier('a1b2c3d4e5f6a7b8', logger(), fetcher);
  const submitted = () =>
    fetcher.mock.calls
      .filter(([endpoint]) => String(endpoint).includes('api.indexnow.org'))
      .map(([, init]) => (JSON.parse(String(init?.body)) as { urlList: string[] }).urlList);
  const recorded = () =>
    (
      database.prepare('SELECT url FROM catalog_indexnow_sent ORDER BY url').all() as {
        url: string;
      }[]
    ).map((row) => new URL(row.url).pathname);
  return { database, notify, submitted, recorded, fetcher };
}

describe('holdVacancyCards (B977)', () => {
  it.each([undefined, '', 'off', 'ON', '1', 'true'])(
    'при значении %j придерживает карточки и пишет их число',
    (value) => {
      const log = logger();
      const urls = [...OTHERS, CARD, { path: '/vacancies/job/b' }];

      expect(holdVacancyCards(urls, log, { OPENQAREER_INDEXNOW_CARDS: value })).toEqual(OTHERS);
      expect(log.info).toHaveBeenCalledWith({ heldCards: 2 }, 'indexnow-cards-held');
    },
  );

  it('при on отдаёт всё и пишет ноль', () => {
    const log = logger();

    expect(holdVacancyCards([...OTHERS, CARD], log, ON)).toEqual([...OTHERS, CARD]);
    expect(log.info).toHaveBeenCalledWith({ heldCards: 0 }, 'indexnow-cards-held');
  });

  it('карточка не уходит ни в первый раз, ни с новой датой; остальное уходит', async () => {
    const { database, notify, submitted } = world();
    const send = (urls: typeof OTHERS) => notify(database, holdVacancyCards(urls, logger(), {}));

    await send([...OTHERS, CARD]);
    await send([...OTHERS, { ...CARD, lastmod: '2026-12-25' }]);

    expect(submitted()).toEqual([OTHERS.map((item) => `https://openqareer.com${item.path}`)]);
  });

  it('после паузы: записи остальных целы и не уходят снова, карточки уходят по on один раз', async () => {
    const { database, notify, submitted, recorded, fetcher } = world();
    await notify(database, [...OTHERS, CARD]);
    fetcher.mockClear();

    await notify(database, holdVacancyCards([...OTHERS, CARD], logger(), {}));

    expect(fetcher).not.toHaveBeenCalled();
    expect(recorded()).toEqual(OTHERS.map((item) => item.path).sort());

    await notify(database, holdVacancyCards([...OTHERS, CARD], logger(), ON));
    await notify(database, holdVacancyCards([...OTHERS, CARD], logger(), ON));

    expect(submitted()).toEqual([['https://openqareer.com/vacancies/job/a']]);
  });
});
