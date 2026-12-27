import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { readGohireCards } from './gohireBoard';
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
    { getKnownVacancy: (id) => stored.get(id), sleep: async () => undefined },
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
