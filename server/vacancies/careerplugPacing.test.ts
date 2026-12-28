import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { buildMultiSourceFetcher } from './multiSourceFetcher';

const SOURCE: VacancySourceConfig = {
  id: 'ats-careerplug-lexigoza-1',
  name: 'Lexi Goza',
  type: 'json_api',
  enabled: true,
  targetUrl: 'https://lexigoza-1.careerplug.com/jobs',
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
};

/** Разметка сохранённой 29.12 доски, урезанная до ссылок и JSON-LD. */
const LISTING = `<ul>
  <li><a href="/jobs/3563901">Account Associate</a></li>
  <li><a href="/jobs/3563902">Sales Producer</a></li>
</ul>`;
const CARD = `<script type="application/ld+json">{"@context":"https://schema.org","@type":"JobPosting",
"title":"Account Associate","description":"Benefits: health insurance, paid time off.",
"datePosted":"2026-12-20","hiringOrganization":{"@type":"Organization","name":"Lexi Goza"}}</script>`;

afterEach(() => vi.unstubAllGlobals());

/** `card` — чем площадка отвечает на карточку вакансии. */
function setup(card: () => Response, known: Record<string, UnifiedVacancy> = {}) {
  const asked: string[] = [];
  const slept: number[] = [];
  vi.stubGlobal('fetch', async (input: string | URL) => {
    const url = String(input);
    asked.push(url);
    if (!url.includes('/jobs/')) {
      return new Response(url.includes('page=') ? '<ul></ul>' : LISTING);
    }
    return card();
  });
  const fetcher = buildMultiSourceFetcher(null as never, null as never, undefined, {
    getKnownVacancy: (id) => known[id],
    sleep: async (ms) => void slept.push(ms),
  });
  const cards = () => asked.filter((url) => url.includes('/jobs/'));
  return { read: () => fetcher(SOURCE), cards, slept };
}

function stored(n: number): UnifiedVacancy {
  return {
    id: `${SOURCE.id}:${n}`,
    title: 'Account Associate',
    company: 'Lexi Goza',
    description: 'Benefits: health insurance, paid time off.',
    url: `https://lexigoza-1.careerplug.com/jobs/${n}`,
    publishedAt: new Date().toISOString(),
  } as UnifiedVacancy;
}

const limited = () => new Response('', { status: 429 });
const vacanciesOf = (result: unknown) =>
  Array.isArray(result) ? result : (result as { vacancies: UnifiedVacancy[] }).vacancies;

describe('CareerPlug: всплеск запросов не делает доску пустой (B886)', () => {
  it('известную вакансию с текстом карточкой не перезапрашивает', async () => {
    const { read, cards } = setup(limited, {
      [`${SOURCE.id}:3563901`]: stored(3563901),
      [`${SOURCE.id}:3563902`]: stored(3563902),
    });

    expect(vacanciesOf(await read())).toHaveLength(2);
    expect(cards()).toEqual([]);
  });

  it('429 на карточках без единой прочитанной — отказ источника, а не пустая доска', async () => {
    const { read, cards } = setup(limited);

    await expect(read()).rejects.toThrow(/429/);
    expect(cards()).toHaveLength(1);
  });

  it('429 после прочитанного: остальное не спрашивает, чтение неполное', async () => {
    const { read } = setup(limited, { [`${SOURCE.id}:3563901`]: stored(3563901) });

    const result = await read();

    expect(vacanciesOf(result)).toHaveLength(1);
    expect(result).toMatchObject({ partial: true });
  });

  it('запросы идут по очереди с паузой', async () => {
    const { read, slept } = setup(() => new Response(CARD));

    expect(vacanciesOf(await read())).toHaveLength(2);
    expect(slept.length).toBeGreaterThanOrEqual(3);
    expect(Math.max(...slept)).toBeLessThanOrEqual(5_000);
  });
});
