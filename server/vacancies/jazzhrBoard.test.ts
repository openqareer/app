import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { JAZZHR_CARDS_BUDGET_MS, jazzhrListed, readJazzhrCards } from './jazzhrBoard';
import { buildMultiSourceFetcher } from './multiSourceFetcher';

const BASE = 'https://acme.applytojob.com/apply';
const item = (id: string, title: string, place: string) => `<li class="list-group-item">
  <h3 class='list-group-item-heading'><a href="${BASE}/${id}/Role">
    ${title} </a></h3>
  <ul class='list-inline list-group-item-text'><li><i class='fa fa-map-marker'></i>${place}</li></ul>
</li>`;
const listing = (rows: string[]) => `<html><ul class='list-group'>${rows.join('')}</ul></html>`;
const card = (title: string) =>
  `<script type="application/ld+json">${JSON.stringify({
    '@type': 'JobPosting',
    title,
    description: 'Full text of the job',
    jobLocation: { address: { addressLocality: 'Ogden', addressRegion: 'UT' } },
  })}</script>`;

const source: VacancySourceConfig = {
  id: 'ats-jazzhr-acme',
  name: 'Acme',
  type: 'json_api',
  enabled: true,
  targetUrl: BASE,
  refreshIntervalMinutes: 720,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
};

const page = (text: string) =>
  `<div id="job-description" class="description"><div><p>${text}</p></div></div>`;

/** Второе чтение видит то, что сохранило первое. */
function board(rows: () => string[], cardPage: () => string = () => card('Account Manager')) {
  const stored = new Map<string, UnifiedVacancy>();
  const requests: string[] = [];
  vi.stubGlobal('fetch', async (input: string | URL) => {
    const url = String(input);
    requests.push(url);
    return new Response(url === BASE ? listing(rows()) : cardPage());
  });
  const fetcher = buildMultiSourceFetcher(
    async () => ({}) as never,
    async () => ({}) as never,
    undefined,
    { getKnownVacancy: (id) => stored.get(id) },
  );
  const read = async () => {
    requests.length = 0;
    const reading = await fetcher(source);
    const vacancies = Array.isArray(reading) ? reading : reading.vacancies;
    for (const vacancy of vacancies) stored.set(vacancy.id, vacancy);
    const partial = !Array.isArray(reading) && reading.partial === true;
    return { vacancies, partial, requests: [...requests] };
  };
  return { read };
}

/** День, когда вакансия a1 в долю перечитывания не попадает, и день, когда попадает. */
const QUIET_DAY = 0;

async function refreshedDays(): Promise<number[]> {
  const stored = { title: 'Account Manager', location: 'Ogden, UT', description: 'old text' };
  const days: number[] = [];
  for (let day = 0; day < 40; day += 1) {
    let asked = 0;
    await readJazzhrCards({
      sourceId: source.id,
      sourceName: source.name,
      links: [{ id: 'a1', url: `${BASE}/a1` }],
      listingHtml: listing([item('a1', 'Account Manager', 'Ogden, UT')]),
      getKnown: () => stored as UnifiedVacancy,
      fetchCard: async () => {
        asked += 1;
        return '';
      },
      now: () => day * 86_400_000,
    });
    if (asked) days.push(day);
  }
  return days;
}

describe('B911 — JazzHR не перекачивает известные карточки', () => {
  beforeEach(() => vi.useFakeTimers({ now: QUIET_DAY, toFake: ['Date'] }));
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('известная карточка перечитывается примерно в каждый четвёртый день', async () => {
    const days = await refreshedDays();

    expect(days).not.toContain(QUIET_DAY);
    expect(days.length).toBeGreaterThan(4);
    expect(days.length).toBeLessThan(18);
  });

  it('перечитанная карточка обновляет текст, а неудачная оставляет прежний', async () => {
    const [day] = await refreshedDays();
    const stored = { title: 'Account Manager', location: 'Ogden, UT', description: 'old text' };
    const input = {
      sourceId: source.id,
      sourceName: source.name,
      links: [{ id: 'a1', url: `${BASE}/a1` }],
      listingHtml: listing([item('a1', 'Account Manager', 'Ogden, UT')]),
      getKnown: () => stored as UnifiedVacancy,
      now: () => day! * 86_400_000,
    };

    const fresh = await readJazzhrCards({
      ...input,
      fetchCard: async () => page('new text'),
    });
    const broken = await readJazzhrCards({
      ...input,
      fetchCard: async () => Promise.reject(new Error('503')),
    });

    expect(fresh.records.map((r) => r.description)).toEqual(['<div><p>new text</p></div>']);
    expect(broken).toMatchObject({ unread: 0, failed: false });
    expect(broken.records.map((r) => r.description)).toEqual(['old text']);
  });

  it('берёт название и место из списка', () => {
    expect(jazzhrListed(listing([item('a1', 'R&amp;D Lead', 'Ogden, UT')])).get('a1')).toEqual({
      title: 'R&D Lead',
      location: 'Ogden, UT',
    });
  });

  it('второе чтение той же доски делает только запрос списка', async () => {
    const acme = board(() => [item('a1', 'Account Manager', 'Ogden, UT')]);
    expect((await acme.read()).requests).toHaveLength(2);

    const second = await acme.read();

    expect(second.requests).toEqual([BASE]);
    expect(second.vacancies.map((v) => v.description)).toEqual(['Full text of the job']);
  });

  it('страна, дописанная в списке, не считается переездом', async () => {
    const acme = board(() => [item('a1', 'Account Manager', 'Ogden, UT, United States')]);
    await acme.read();

    expect((await acme.read()).requests).toEqual([BASE]);
  });

  it.each(['Ogden, UT, Salt Lake County', 'Ogden, UT, USA, Suite 5', 'Ogden, Utah'])(
    'любое другое отличие места («%s») — карточка читается заново',
    async (shown) => {
      let place = 'Ogden, UT';
      const acme = board(() => [item('a1', 'Account Manager', place)]);
      await acme.read();
      place = shown;

      expect((await acme.read()).requests).toHaveLength(2);
    },
  );

  it('изменилось место в списке — карточка читается заново', async () => {
    let place = 'Ogden, UT';
    const acme = board(() => [item('a1', 'Account Manager', place)]);
    await acme.read();
    place = 'Provo, UT';

    expect((await acme.read()).requests).toHaveLength(2);
  });

  it('после предела времени новые не запрашиваются и остаются на следующее чтение', async () => {
    let clock = 0;
    const links = ['a1', 'a2', 'a3', 'a4', 'a5'].map((id) => ({ id, url: `${BASE}/${id}` }));
    const stored = new Map<string, UnifiedVacancy>();
    const input = {
      sourceId: source.id,
      sourceName: source.name,
      links,
      listingHtml: listing(links.map(({ id }) => item(id, 'Account Manager', 'Ogden, UT'))),
      getKnown: (id: string) => stored.get(id),
      fetchCard: async () => {
        clock += JAZZHR_CARDS_BUDGET_MS / 2;
        return page('text');
      },
      now: () => clock,
    };
    const first = await readJazzhrCards(input);
    expect(first.records.length + first.unread).toBe(5);
    expect(first.unread).toBeGreaterThan(0);
    for (const record of first.records) {
      const id = `${source.id}:${String(record.externalId)}`;
      const known = { title: 'Account Manager', location: 'Ogden, UT', description: 'text' };
      stored.set(id, known as UnifiedVacancy);
    }

    const second = await readJazzhrCards(input);

    expect(second.unread).toBeLessThan(first.unread);
  });

  it('без разметки берёт текст из job-description, название и место из списка, без даты', async () => {
    const acme = board(
      () => [item('a1', 'Account Manager', 'Ogden, UT')],
      () => page('Plain <b>text</b> of the job'),
    );

    const first = await acme.read();

    expect(first.vacancies).toMatchObject([
      { title: 'Account Manager', company: 'Acme', location: 'Ogden, UT' },
    ]);
    expect(first.vacancies[0]!.description).toContain('Plain text of the job');
    expect(first.vacancies[0]!.publishedAt).toBe(new Date(0).toISOString());
    expect((await acme.read()).requests).toEqual([BASE]);
  });

  it('пустой блок текстом не считается, а доска при этом не неполная', async () => {
    const acme = board(
      () => [item('a1', 'Account Manager', 'Ogden, UT')],
      () => page(' &nbsp; '),
    );

    expect(await acme.read()).toMatchObject({ vacancies: [], partial: false });
  });

  it('изменившаяся и непрочитанная известная вакансия остаётся в ответе прежней', async () => {
    let title = 'Account Manager';
    let html = card('Account Manager');
    const acme = board(
      () => [item('a1', title, 'Ogden, UT')],
      () => html,
    );
    await acme.read();
    title = 'Senior Account Manager';
    html = '<html></html>';

    const second = await acme.read();

    expect(second.partial).toBe(false);
    expect(second.vacancies.map((v) => v.title)).toEqual(['Account Manager']);
  });

  it.each(['Remote', 'Remote, United States'])(
    '«%s» в списке при городе в разметке — после первого чтения не перечитывается',
    async (shown) => {
      const acme = board(() => [item('a1', 'Account Manager', shown)]);
      expect((await acme.read()).vacancies).toMatchObject([
        { location: 'Ogden, UT', isRemote: true },
      ]);

      expect((await acme.read()).requests).toEqual([BASE]);
    },
  );

  it('ставшая удалённой вакансия перечитывается один раз', async () => {
    let place = 'Ogden, UT';
    const acme = board(() => [item('a1', 'Account Manager', place)]);
    await acme.read();
    place = 'Remote';

    expect((await acme.read()).requests).toHaveLength(2);
    expect((await acme.read()).requests).toEqual([BASE]);
  });

  it('ссылка подтверждения отклика — не вакансия', async () => {
    const acme = board(() => [
      item('a1', 'Account Manager', 'Ogden, UT'),
      `<a href="${BASE}/confirm/">Thank you</a>`,
    ]);

    const first = await acme.read();

    expect(first.requests).toHaveLength(2);
    expect(first.vacancies).toHaveLength(1);
  });

  it('страна с диакритикой в справочнике тоже страна', async () => {
    const acme = board(() => [item('a1', 'Account Manager', 'Ogden, UT, Reunion')]);
    await acme.read();

    expect((await acme.read()).requests).toEqual([BASE]);
  });

  it('разметка без места — берётся место из списка и второй раз карточка не читается', async () => {
    const acme = board(
      () => [item('a1', 'Account Manager', 'Portugal')],
      () =>
        `<script type="application/ld+json">{"@type":"JobPosting","title":"Account Manager","description":"Text"}</script>`,
    );
    expect((await acme.read()).vacancies).toMatchObject([{ location: 'Portugal' }]);

    expect((await acme.read()).requests).toEqual([BASE]);
  });

  it.each([
    ['пустой', listing([])],
    ['оборванный', listing([item('a1', 'Account Manager', 'Ogden, UT')]).replace('</html>', '')],
  ])('%s список не считается полным чтением — по нему ничего не снимают', async (_, html) => {
    vi.stubGlobal(
      'fetch',
      async (input: string | URL) =>
        new Response(String(input) === BASE ? html : card('Account Manager')),
    );
    const fetcher = buildMultiSourceFetcher(
      async () => ({}) as never,
      async () => ({}) as never,
      undefined,
      { getKnownVacancy: () => undefined },
    );

    expect(await fetcher(source)).toMatchObject({ partial: true });
  });

  it('новые берутся порцией на сутки по всем доскам, известные в неё не входят', async () => {
    vi.stubEnv('OPENQAREER_JAZZHR_NEW_CARDS_PER_DAY', '2');
    const links = ['a1', 'a2', 'a3'].map((id) => ({ id, url: `${BASE}/${id}` }));
    const input = {
      sourceId: source.id,
      sourceName: source.name,
      links,
      listingHtml: listing(links.map(({ id }) => item(id, 'Account Manager', 'Ogden, UT'))),
      fetchCard: async () => page('text'),
      now: () => 500 * 86_400_000,
    };

    expect(await readJazzhrCards(input)).toMatchObject({ unread: 1, failed: false });
    expect(await readJazzhrCards(input)).toMatchObject({ unread: 3 });
    expect(await readJazzhrCards({ ...input, now: () => 501 * 86_400_000 })).toMatchObject({
      unread: 1,
    });
    vi.unstubAllEnvs();
  });
});
