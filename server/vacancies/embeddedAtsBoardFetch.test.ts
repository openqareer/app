import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';

const net = vi.hoisted(() => ({ pages: {} as Record<string, string> }));

vi.mock('../connectors/publicFetch', () => {
  const answer = async (input: string | URL) => {
    const body = net.pages[String(input)];
    return new Response(body ?? 'нет', { status: body === undefined ? 429 : 200 });
  };
  return { publicFetch: answer, publicWebFetch: answer };
});

const { fetchEmbeddedAtsBoard } = await import('./embeddedAtsBoardFetch');
const { isPartialReading } = await import('./partialReading');

const feed = 'https://acme.teamtailor.com/jobs.rss';
const rss = (from: number, to: number) =>
  `<rss><channel>${Array.from(
    { length: to - from },
    (_, i) =>
      `<item><title>Engineer</title><description>Text</description><guid>g-${from + i}</guid>` +
      `<pubDate>Mon, 21 Dec 2026 18:08:48 +0100</pubDate>` +
      `<link>https://acme.teamtailor.com/jobs/${8_000_000 + from + i}-e</link></item>`,
  ).join('')}</channel></rss>`;
const read = async () => {
  const source = { id: 'src-company-site-acme', name: 'Acme Careers' } as VacancySourceConfig;
  const reading = fetchEmbeddedAtsBoard('teamtailor', 'acme', source, '2026-12-22T00:00:00.000Z');
  await vi.advanceTimersByTimeAsync(5_000);
  return reading;
};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('B886: доска Teamtailor, встроенная в сайт компании', () => {
  it('читается дальше первой сотни и остаётся вакансиями сайта', async () => {
    net.pages = { [feed]: rss(0, 100), [`${feed}?offset=100`]: rss(100, 130) };
    const found = await read();
    expect(found).toHaveLength(130);
    expect(isPartialReading(found)).toBe(false);
    expect(found[129]).toMatchObject({
      id: 'ats-teamtailor-acme:g-129',
      company: 'Acme',
      provenance: { sourceId: 'src-company-site-acme' },
    });
  });

  it('отказ второй страницы помечает чтение неполным', async () => {
    net.pages = { [feed]: rss(0, 100) };
    const found = await read();
    expect(found).toHaveLength(100);
    expect(isPartialReading(found)).toBe(true);
  });
});
