import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { readGohireCards } from './gohireBoard';
import { GOHIRE_REST_MS, GohirePace } from './gohirePace';
import { buildMultiSourceFetcher } from './multiSourceFetcher';

const BASE = 'https://jobs.gohire.io/acme';
const source: VacancySourceConfig = {
  id: 'ats-gohire-acme',
  name: 'Acme',
  type: 'json_api',
  enabled: true,
  targetUrl: `${BASE}/`,
  refreshIntervalMinutes: 720,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
};
const listing = (ids: number[]) =>
  `<html>${ids.map((id) => `<a href="${BASE}/role-${id}/">Role</a>`).join('')}</html>`;
const card = `<script type="application/ld+json">${JSON.stringify({
  '@type': 'JobPosting',
  title: 'Role',
  description: 'Full text of the job',
})}</script>`;

/** Разметка живой карточки без JobPosting (29.12), текст и названия заменены. */
const plainCard = `<html><head><title>Role | Jobs at Acme &amp; Co</title>
<meta property="og:site_name" content="Acme &amp; Co" /><meta property="og:site_name" content="GoHire" />
</head><body><div class="jp-view"><div class="jp-header"><h1>Data Clerk at Acme &amp; Co</h1>
<div class="jp-sidebar-item"><p class="jp-sidebar-item-title">Location</p>
<p class="jp-sidebar-item-data">Cranford, United States</p></div>
<div class="jp-sidebar-item"><p class="jp-sidebar-item-title">Date Posted</p>
<p class="jp-sidebar-item-data">February 18th, 2026</p></div></div>
<div class="jp-text"><div><p>Job Summary<br>Enter data.</p></div><p>Benefits:<br>401(k)</p></div>
<div class="jp-btm"><a href="#">Apply Now</a></div></div></body></html>`;

/** Второе чтение видит то, что сохранило первое. */
function board(ids: () => number[], cardPage: (url: string) => Response) {
  const stored = new Map<string, UnifiedVacancy>();
  const cards: string[] = [];
  vi.stubGlobal('fetch', async (input: string | URL) => {
    const url = new URL(String(input));
    if (url.pathname === '/acme/') {
      return new Response(listing(url.searchParams.get('page') ? [] : ids()));
    }
    cards.push(url.href);
    return cardPage(url.href);
  });
  const fetcher = buildMultiSourceFetcher(
    async () => ({}) as never,
    async () => ({}) as never,
    undefined,
    {
      getKnownVacancy: (id) => stored.get(id),
      sleep: async () => undefined,
      gohirePace: new GohirePace(),
    },
  );
  return async () => {
    cards.length = 0;
    const reading = await fetcher(source);
    const vacancies = Array.isArray(reading) ? reading : reading.vacancies;
    for (const vacancy of vacancies) stored.set(vacancy.id, vacancy);
    const partial = !Array.isArray(reading) && reading.partial === true;
    return { vacancies, partial, cards: [...cards] };
  };
}

describe('B911 — GoHire не перекачивает известные карточки', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('второе чтение не открывает известную карточку', async () => {
    vi.useFakeTimers({ now: 0, toFake: ['Date'] });
    const read = board(
      () => [101],
      () => new Response(card),
    );
    expect((await read()).cards).toHaveLength(1);

    const second = await read();

    expect(second.vacancies.map((v) => v.description)).toEqual(['Full text of the job']);
    expect(second.cards.length).toBeLessThanOrEqual(1);
    expect(second.partial).toBe(false);
  });

  it('карточка без разметки не делает чтение неполным', async () => {
    const read = board(
      () => [101, 102],
      (url) => new Response(url.includes('102') ? '<html></html>' : card),
    );

    const first = await read();

    expect(first.vacancies).toHaveLength(1);
    expect(first.partial).toBe(false);
  });

  it('карточка без разметки даёт полный текст', async () => {
    const read = board(
      () => [103],
      () => new Response(plainCard),
    );

    const [vacancy] = (await read()).vacancies;

    expect(vacancy).toMatchObject({
      title: 'Data Clerk',
      company: 'Acme & Co',
      location: 'Cranford, United States',
    });
    expect(vacancy!.publishedAt).toContain('2026-02-18');
    const text = vacancy!.fullDescription || vacancy!.description;
    expect(text).toContain('Enter data.');
    expect(text).toContain('401(k)');
    expect(text).not.toContain('Apply Now');
  });

  it('на отказе 429 новые карточки дальше не запрашиваются', async () => {
    const links = [1, 2, 3, 4, 5, 6].map((id) => ({ id: `${id}`, url: `${BASE}/role-${id}/` }));
    let asked = 0;

    const reading = await readGohireCards({
      sourceId: source.id,
      sourceName: source.name,
      links,
      now: () => 0,
      fetchCard: async () => {
        asked += 1;
        throw new Error('vacancy_source_unreachable: 429');
      },
    });

    expect(asked).toBeLessThanOrEqual(2);
    expect(reading.unread).toBeGreaterThanOrEqual(4);
  });
});

describe('B911 — отказ GoHire ставит на паузу весь хост', () => {
  afterEach(() => vi.unstubAllGlobals());

  function host(status: number) {
    const asked: string[] = [];
    let nowMs = 1_000_000;
    vi.stubGlobal('fetch', async (input: string | URL) => {
      asked.push(String(input));
      return new Response('refused', { status });
    });
    const pace = new GohirePace();
    const fetcher = buildMultiSourceFetcher(
      async () => ({}) as never,
      async () => ({}) as never,
      undefined,
      { now: () => nowMs, sleep: async () => undefined, gohirePace: pace },
    );
    const other = { ...source, id: 'ats-gohire-other', targetUrl: 'https://jobs.gohire.io/other/' };
    return { asked, fetcher, pace, other, later: (ms: number) => (nowMs += ms) };
  }

  it('429 на одной доске не пускает следующую, и она не получает ошибку', async () => {
    const { asked, fetcher, other, later } = host(429);
    await expect(fetcher(source)).rejects.toThrow(/429/);

    const waiting = await fetcher(other);

    expect(waiting).toEqual({ vacancies: [], partial: true });
    expect(asked).toHaveLength(1);
    later(GOHIRE_REST_MS);
    await expect(fetcher(other)).rejects.toThrow(/429/);
    expect(asked).toHaveLength(2);
  });

  it('на 403 второго запроса нет', async () => {
    const { asked, fetcher, pace } = host(403);

    await expect(fetcher(source)).rejects.toThrow(/403/);

    expect(asked).toHaveLength(1);
    expect(pace.resting(1_000_000)).toBe(true);
  });
});
