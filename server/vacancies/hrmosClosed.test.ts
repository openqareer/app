import { afterEach, describe, expect, it, vi } from 'vitest';
import { hrmosApplyClosed } from './hrmosClosed';
import { createHttpLinkProbe, judgeLinkOutcome } from './linkLivenessProbe';
import { buildMultiSourceFetcher } from './multiSourceFetcher';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';

const base = 'https://hrmos.co/pages/acme/jobs';
const closedCard =
  '<h1>営業</h1><section class="pg-apply-box"><a class="sg-button l disabled">募集終了</a></section>';
const openCard = (id: string) =>
  `<h1>営業 ${id}</h1><p>募集終了の時期は未定です</p><a class="sg-button l" href="/pages/acme/jobs/${id}/apply">応募する</a>` +
  `<script type="application/ld+json">{"@type":"JobPosting","title":"Sales ${id}","description":"Full text of the role","datePosted":"2026-12-20","jobLocation":{"address":{"addressLocality":"Tokyo"}}}</script>`;

const board: VacancySourceConfig = {
  id: 'ats-hrmos-acme',
  name: 'HRMOS',
  type: 'json_api',
  targetUrl: base,
  enabled: true,
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
};

const html = (body: string) =>
  new Response(body, { status: 200, headers: { 'content-type': 'text/html' } });

const refuse = async (): Promise<never> => {
  throw new Error('not used');
};

describe('HRMOS: кнопка «набор закрыт»', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('узнаётся по самой кнопке, а не по фразе на странице', () => {
    expect(hrmosApplyClosed(`${base}/1`, closedCard)).toBe(true);
    expect(hrmosApplyClosed(`${base}/2`, openCard('2'))).toBe(false);
    expect(hrmosApplyClosed('https://example.com/1', closedCard)).toBe(false);
  });

  it('большая чужая страница из незакрытых тегов разбирается быстро', () => {
    const started = performance.now();
    expect(hrmosApplyClosed(`${base}/1`, '<a class="sg-button '.repeat(100_000))).toBe(false);
    expect(performance.now() - started).toBeLessThan(1_000);
  });

  it('в чтении доски закрытая карточка не берётся и не делает чтение неполным', async () => {
    vi.stubGlobal('fetch', async (input: string | URL) => {
      const url = new URL(String(input));
      if (url.pathname === '/pages/acme/jobs') {
        return html(
          url.searchParams.has('page')
            ? ''
            : '<a href="/pages/acme/jobs/1">a</a><a href="/pages/acme/jobs/2">b</a>',
        );
      }
      return html(url.pathname.endsWith('/1') ? closedCard : openCard('2'));
    });
    const fetcher = buildMultiSourceFetcher(refuse, refuse, undefined, {
      sleep: async () => {},
      now: () => 0,
    });

    const reading = await fetcher(board);

    expect(Array.isArray(reading)).toBe(true);
    expect((reading as Array<{ title: string }>).map(({ title }) => title)).toEqual(['Sales 2']);
  });

  it('в проверке ссылок закрытая кнопка значит «снята», активная — нет', async () => {
    const probe = createHttpLinkProbe({
      getOnly: true,
      fetchImpl: (async (input: string | URL | Request) =>
        html(String(input).endsWith('/1') ? closedCard : openCard('2'))) as typeof fetch,
    });
    const closed = await probe(`${base}/1`);
    const open = await probe(`${base}/2`);

    expect(judgeLinkOutcome(closed, `${base}/1`).verdict).toBe('gone');
    expect(judgeLinkOutcome(open, `${base}/2`).verdict).not.toBe('gone');
  });
});
