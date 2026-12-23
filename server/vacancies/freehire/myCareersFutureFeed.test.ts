import { describe, expect, it } from 'vitest';
import { heapAfterGc } from '../../testHelpers/heapAfterGc';
import { createFeedClient } from './feedClient';
import { myCareersFutureFeed } from './internationalPlatformFeeds';

const PAGE = 100;
const context = { observedAt: '2026-12-23T00:00:00.000Z', sourceName: 'MyCareersFuture' };

const paragraphs = (id: string): string =>
  `<p>Role ${id}</p>${'<p>Plan and run maintenance work on the site.</p>'.repeat(80)}`;

/** Ответ площадки собирается в момент запроса, чтобы сам тест не держал страницы в памяти. */
function site(pages: number) {
  return createFeedClient({
    fetchImpl: (async (input: string | URL | Request) => {
      const page = Number(new URL(String(input)).searchParams.get('page'));
      const results = Array.from({ length: page < pages ? PAGE : 0 }, (_, i) => ({
        uuid: `job-${page}-${i}`,
        title: 'Senior Maintenance Engineer',
        postedCompany: { name: 'Example Industrial Group' },
        description: paragraphs(`${page}-${i}`),
      }));
      return new Response(JSON.stringify({ results }));
    }) as typeof fetch,
    sleep: async () => {},
  });
}

describe('MyCareersFuture', () => {
  it('отдаёт описание текстом, без разметки', async () => {
    const reading = await myCareersFutureFeed.list(site(1), context, 'src-fh-mycareersfuture');
    expect(reading.partial).toBe(false);
    expect(reading.vacancies).toHaveLength(PAGE);
    expect(reading.vacancies[0]?.description.startsWith('Role 0-0\n\nPlan and run')).toBe(true);
    expect(reading.vacancies[0]?.description).not.toContain('<');
  });

  // B916: обход берёт около 80 тысяч вакансий; разметка и текст рядом не помещались в память.
  it('пока собираются карточки, не держит рядом с текстом исходную разметку', async () => {
    const pages = 60;
    const rawBytes = pages * PAGE * paragraphs('00-00').length;
    const total = pages * PAGE;
    let asked = 0;
    let held = 0;
    const before = heapAfterGc();

    await myCareersFutureFeed.list(site(pages), context, 'src-fh-mycareersfuture', () => {
      asked += 1;
      // Последняя карточка: собраны все, а прочитанные строки ещё живы.
      if (asked === total) held = heapAfterGc() - before;
      return undefined;
    });

    expect(asked).toBe(total);
    expect(held).toBeLessThan(rawBytes * 1.4);
  });
});
