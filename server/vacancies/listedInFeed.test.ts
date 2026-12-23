import { describe, expect, it } from 'vitest';
import { createHttpLinkProbe, judgeLinkOutcome } from './linkLivenessProbe';

/**
 * B891: работодатель выключает страницу вакансий на площадке и показывает их на своём сайте.
 * 404 по ссылке тогда ничего не говорит о вакансии: снимает только пропажа из ленты.
 */
function probeWith(pages: Record<string, readonly [number, string?]>) {
  const asked: string[] = [];
  const probe = createHttpLinkProbe({
    fetchImpl: async (input) => {
      const url = String(input);
      asked.push(url);
      const [status, body] = pages[url] ?? [404];
      return new Response(body ?? null, { status });
    },
  });
  return { probe, asked };
}

const verdictOf = async (probe: ReturnType<typeof createHttpLinkProbe>, url: string) =>
  judgeLinkOutcome(await probe(url), url).verdict;

const UUID = '8fbb803d-fd4d-4472-b8e4-a4af6e0cd037';
const PERSONIO = 'https://acme.jobs.personio.de/job/707266';
const ASHBY = `https://jobs.ashbyhq.com/Acme/${UUID}`;
const LEVER = `https://jobs.eu.lever.co/acme/${UUID}`;

describe('404 на площадке при вакансии в официальной ленте', () => {
  it.each([
    [
      PERSONIO,
      'https://acme.jobs.personio.de/xml',
      '<workzag-jobs><position><id>707266</id></position></workzag-jobs>',
    ],
    [
      ASHBY,
      'https://api.ashbyhq.com/posting-api/job-board/Acme',
      JSON.stringify({ jobs: [{ id: UUID, isListed: true }] }),
    ],
    [LEVER, `https://api.eu.lever.co/v0/postings/acme/${UUID}`, '{}'],
  ])('не снимает вакансию: %s', async (url, feed, body) => {
    const { probe } = probeWith({ [feed]: [200, body] });

    expect(await verdictOf(probe, url)).toBe('unknown');
  });

  it.each([
    [
      PERSONIO,
      'https://acme.jobs.personio.de/xml',
      '<workzag-jobs><position><id>1</id></position></workzag-jobs>',
    ],
    [
      ASHBY,
      'https://api.ashbyhq.com/posting-api/job-board/Acme',
      JSON.stringify({ jobs: [{ id: UUID, isListed: false }] }),
    ],
  ])('снимает, когда лента её не показывает: %s', async (url, feed, body) => {
    const { probe } = probeWith({ [feed]: [200, body] });

    expect(await verdictOf(probe, url)).toBe('gone');
  });

  it('снимает, когда ленты у площадки больше нет', async () => {
    const { probe } = probeWith({});

    expect(await verdictOf(probe, LEVER)).toBe('gone');
  });

  it('не снимает, когда ленту прочесть не удалось', async () => {
    const { probe } = probeWith({ 'https://acme.jobs.personio.de/xml': [503] });

    expect(await verdictOf(probe, PERSONIO)).toBe('unknown');
  });

  it('открытую страницу в ленте не перепроверяет', async () => {
    const { probe, asked } = probeWith({ [PERSONIO]: [200] });

    expect(await verdictOf(probe, PERSONIO)).toBe('open');
    expect(asked).toEqual([PERSONIO]);
  });

  it('ленту доски на пачку мёртвых ссылок читает один раз', async () => {
    const feed = 'https://acme.jobs.personio.de/xml';
    const { probe, asked } = probeWith({ [feed]: [200, '<workzag-jobs></workzag-jobs>'] });

    await Promise.all([1, 2, 3].map((id) => probe(`https://acme.jobs.personio.de/job/${id}`)));
    await probe('https://acme.jobs.personio.de/job/4');

    expect(asked.filter((url) => url === feed)).toHaveLength(1);
  });

  it('ленту сверх предела размера не читает и вакансию не снимает', async () => {
    const huge = `<workzag-jobs>${' '.repeat(5_000_001)}</workzag-jobs>`;
    const { probe } = probeWith({ 'https://acme.jobs.personio.de/xml': [200, huge] });

    expect(await verdictOf(probe, PERSONIO)).toBe('unknown');
  });

  it('номер вакансии Ashby сравнивает без учёта регистра', async () => {
    const feed = 'https://api.ashbyhq.com/posting-api/job-board/Acme';
    const { probe } = probeWith({ [feed]: [200, JSON.stringify({ jobs: [{ id: UUID }] })] });

    expect(await verdictOf(probe, `https://jobs.ashbyhq.com/Acme/${UUID.toUpperCase()}`)).toBe(
      'unknown',
    );
  });

  it('не спрашивает ленту у посторонних адресов', async () => {
    const { probe, asked } = probeWith({});

    expect(await verdictOf(probe, 'https://example.com/job/707266')).toBe('gone');
    expect(asked.every((url) => url === 'https://example.com/job/707266')).toBe(true);
  });
});
