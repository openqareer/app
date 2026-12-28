import { gzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFeedClient, resetFeedHostBackoff } from './freehire/feedClient';
import { paged } from './freehire/feedKit';
import {
  listSitemapBoard,
  resetSitemapCache,
  type SitemapBoard,
} from './freehire/sitemapJsonLdFeed';
import { fetchIsolvedBoard } from './isolvedBoardSources';
import { buildMultiSourceFetcher } from './multiSourceFetcher';
import { newSyncRecord, runTracked } from './syncStages';
import { readVacancyText, setResponseLimits } from './vacancyResponse';

const TOO_LARGE = 'vacancy_source_response_too_large';
const big = 'x'.repeat(5_000);

const client = (files: (url: string) => string | Uint8Array) =>
  createFeedClient({
    fetchImpl: (async (input: string | URL | Request) =>
      new Response(files(String(input)) as string)) as typeof fetch,
    sleep: async () => {},
    retries: 0,
  });

const board: SitemapBoard = {
  id: 'acme',
  name: 'Acme',
  company: 'Acme',
  market: 'x',
  sitemapUrl: 'https://jobs.acme.ru/sitemap.xml',
  vacancyPattern: /\/vacancy\/(\d+)$/,
};
const map = '<urlset><url><loc>https://jobs.acme.ru/vacancy/1</loc></url></urlset>';
const ctx = { observedAt: '2026-11-10T00:00:00.000Z', sourceName: 'Acme' };

let logged: string[] = [];
beforeEach(() => {
  logged = [];
  vi.spyOn(console, 'info').mockImplementation((line) => void logged.push(String(line)));
  setResponseLimits(1_000, 100);
  resetSitemapCache();
  resetFeedHostBackoff();
});
afterEach(() => {
  setResponseLimits();
  vi.restoreAllMocks();
});

describe('предел ответа площадки', () => {
  it.each(['getText', 'getTextResolved', 'getJson', 'getBytes'] as const)(
    '%s: крупнее предела — ошибка',
    async (method) => {
      await expect(client(() => big)[method]('https://a.example/x')).rejects.toThrow(TOO_LARGE);
    },
  );

  it('объявленный размер крупнее предела отменяет запрос до чтения', async () => {
    const cancel = vi.fn(async () => {});
    const response = {
      headers: new Headers({ 'Content-Length': '5000' }),
      body: { getReader: () => ({}), cancel },
    } as unknown as Response;

    await expect(readVacancyText(response, 'https://a.example/x')).rejects.toThrow(TOO_LARGE);
    expect(cancel).toHaveBeenCalled();
  });

  it('текст из кусков, разрезавших букву, декодируется целиком', async () => {
    const bytes = new TextEncoder().encode('Инженер');
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, 3));
        controller.enqueue(bytes.slice(3));
        controller.close();
      },
    });

    expect(await readVacancyText(new Response(body), 'https://a.example/x')).toBe('Инженер');
  });

  it('крупный ответ называется в журнале: источник, адрес без параметров, байты', async () => {
    await runTracked(newSyncRecord('ats_applicantpro', 'ats-applicantpro-a'), () =>
      client(() => 'y'.repeat(500)).getText('https://a.example/x?key=secret'),
    );

    expect(logged.map((line) => JSON.parse(line))).toEqual([
      {
        msg: 'vacancy-response-large',
        sourceId: 'ats-applicantpro-a',
        url: 'https://a.example/x',
        bytes: 500,
      },
    ]);
  });

  it('карта сайта: крупная — чтение падает, а не становится пустой доской', async () => {
    await expect(
      listSitemapBoard(
        client(() => big),
        board,
        ctx,
        'ats-acme',
      ),
    ).rejects.toThrow(TOO_LARGE);
  });

  it('сжатая карта: размер после распаковки идёт в журнал отдельно', async () => {
    const gz = { ...board, sitemapUrl: 'https://jobs.acme.ru/sitemap.xml.gz' };
    const packed = gzipSync(map + ' '.repeat(400));

    await listSitemapBoard(
      client((url) => (url.endsWith('.gz') ? packed : '<html></html>')),
      gz,
      ctx,
      'ats-acme',
    );

    expect(logged.join()).toContain('"unpacked":true');
  });

  it('крупная страница вакансии: чтение неполное, ничего не снимается', async () => {
    const out = await listSitemapBoard(
      client((url) => (url.endsWith('.xml') ? map : big)),
      board,
      ctx,
      'ats-acme',
    ).catch((error: Error) => error.message);

    expect(out).toBe('vacancy_source_unreachable: no posting page opened');
  });

  it('ApplicantPro: крупная карта — ошибка', async () => {
    const source = { id: 'ats-applicantpro-a', name: 'A' } as never;

    await expect(
      fetchIsolvedBoard(source, 'applicantpro', 'a', {
        client: client(() => big),
        pace: async () => {},
      }),
    ).rejects.toThrow(TOO_LARGE);
  });

  it('постраничная лента: крупная вторая страница — чтение неполное', async () => {
    const feed = client((url) => (url.endsWith('/0') ? '[1]' : `[${'1,'.repeat(2_000)}1]`));

    const out = await paged(feed, 0, async (page) => {
      await feed.getJson(`https://a.example/${page}`);
      return { rows: [{ externalId: String(page) }] as never, more: true };
    }).catch((error: Error) => error.message);

    expect(out).toEqual({ rows: [{ externalId: '0' }], partial: true });
  });

  it('JSON-площадка: крупный ответ — ошибка, а не пустой список', async () => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ jobs: [], pad: big })));
    const refuse = () => {
      throw new Error('не должен вызываться');
    };
    const fetcher = buildMultiSourceFetcher(refuse, refuse, undefined, {
      sleep: async () => {},
      now: () => 0,
    });
    const source = {
      id: 'src-himalayas-api',
      name: 'Himalayas',
      type: 'json_api',
      targetUrl: 'https://himalayas.app/jobs/api?limit=20',
      enabled: true,
    } as never;

    await expect(fetcher(source)).rejects.toThrow(TOO_LARGE);
    vi.unstubAllGlobals();
  });
});
