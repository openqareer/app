import { afterEach, describe, expect, it, vi } from 'vitest';
import { searchHhVacancies } from '../connectors/hhVacancySearch';
import { searchRemotiveVacancies } from '../connectors/remotiveVacancySearch';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { buildMultiSourceFetcher } from './multiSourceFetcher';
import type { SourceReading } from './multiSourceVacancyEngine';
import { useReadingPositions } from './readingPosition';

const MINUTE = 60_000;
const id = 'ats-pandape-acme';
const source = {
  id,
  name: 'Acme',
  type: 'json_api',
  enabled: true,
  targetUrl: 'https://acme.pandape.infojobs.com.br/ListVacancies',
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
} as VacancySourceConfig;

/** Три вакансии; каждая карточка «занимает» заданное время. */
function platform(cardMs: number) {
  let clock = Date.parse('2026-12-24T00:00:00Z');
  const opened: string[] = [];
  vi.spyOn(Date, 'now').mockImplementation(() => clock);
  vi.stubGlobal('fetch', async (url: string) => {
    if (url.endsWith('/ListVacancies')) {
      const view = [1, 2, 3]
        .map((n) => `<a class="card-vacancy" href="/Detail/${n}"><h3>Job ${n}</h3></a>`)
        .join('');
      return Response.json({ subtotal: 3, isLast: true, view });
    }
    opened.push(url.split('/').pop()!);
    clock += cardMs;
    const posting = { '@type': 'JobPosting', title: 'Job', description: 'Full text of the job' };
    return new Response(`<script type="application/ld+json">${JSON.stringify(posting)}</script>`);
  });
  return opened;
}

const known = new Map<string, UnifiedVacancy>();
const fetcher = () =>
  buildMultiSourceFetcher(searchHhVacancies, searchRemotiveVacancies, undefined, {
    getKnownVacancy: (vacancyId) => known.get(vacancyId),
    sleep: async () => undefined,
  });

afterEach(() => {
  known.clear();
  useReadingPositions(':memory:');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Pandape: чтение в срок и продолжение (B911)', () => {
  it('по сроку отдаёт прочитанные карточки, следующее чтение берёт остальные', async () => {
    const opened = platform(4 * MINUTE);
    const first = (await fetcher()(source)) as SourceReading;
    expect(first.partial).toBe(true);
    expect(first.vacancies).toHaveLength(2);

    for (const vacancy of first.vacancies) known.set(vacancy.id, vacancy);
    opened.length = 0;
    const second = await fetcher()(source);
    expect(opened).toEqual(['3']);
    expect(Array.isArray(second) ? second : second.vacancies).toHaveLength(3);
  });

  it('три чтения подряд с непрочитанными карточками видны в журнале', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    platform(7 * MINUTE);
    for (let i = 0; i < 3; i += 1) await fetcher()(source);
    const events = warn.mock.calls.map((call) => String(call[0]));
    expect(events.filter((line) => line.includes('source-read-unfinished'))).toHaveLength(1);
  });
});
