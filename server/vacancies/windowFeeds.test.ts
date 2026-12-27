import { afterEach, describe, expect, it, vi } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { DEFAULT_VACANCY_SOURCES } from './defaultVacancySources';
import { buildMultiSourceFetcher } from './multiSourceFetcher';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';

/**
 * B985: лента, отдающая только последние записи, — не полный список. Вакансия, выпавшая из
 * такого окна, не закрыта, и чтение не должно её снимать.
 */
vi.mock('../connectors/publicHost', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../connectors/publicHost')>()),
  resolvesPublic: async () => true,
}));

const refuse = () => {
  throw new Error('the fetcher must not reach any platform in this test');
};
const fetcher = () =>
  buildMultiSourceFetcher(refuse, refuse, undefined, { sleep: async () => {}, now: () => 0 });
const registered = (id: string): VacancySourceConfig => ({
  ...DEFAULT_VACANCY_SOURCES.find((source) => source.id === id)!,
});
const json = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
const jobicyJob = (n: number) => ({
  id: n,
  jobTitle: `Role ${n}`,
  companyName: 'Acme',
  jobDescription: 'text',
  url: `https://jobicy.com/jobs/${n}-role`,
  pubDate: new Date().toISOString(),
});

afterEach(() => vi.unstubAllGlobals());

describe('a feed that shows only its latest entries', () => {
  it('keeps a vacancy that scrolled out of the window', async () => {
    let window = [jobicyJob(1), jobicyJob(2)];
    vi.stubGlobal('fetch', async () => json({ jobs: window }));
    const engine = new MultiSourceVacancyEngine({
      sources: [registered('src-jobicy')],
      fetcher: fetcher(),
    });

    await engine.syncSource('src-jobicy');
    window = [jobicyJob(2), jobicyJob(3)];
    await engine.syncSource('src-jobicy');

    expect(
      engine
        .getVacancies()
        .items.map((item) => item.title)
        .sort(),
    ).toEqual(['Role 1', 'Role 2', 'Role 3']);
  });

  it('keeps the earlier 288 of Arbeitnow when a page brings 300 new entries', async () => {
    const job = (n: number) => ({
      slug: `role-${n}`,
      title: `Role ${n}`,
      company_name: `Company ${n}`,
      description: 'text',
      url: `https://www.arbeitnow.com/jobs/companies/company-${n}/role-${n}`,
      created_at: Math.floor(Date.now() / 1000),
    });
    let range = { from: 1, size: 288 };
    vi.stubGlobal('fetch', async () =>
      json({ data: Array.from({ length: range.size }, (_, i) => job(range.from + i)) }),
    );
    const engine = new MultiSourceVacancyEngine({
      sources: [registered('src-arbeitnow')],
      fetcher: fetcher(),
    });

    await engine.syncSource('src-arbeitnow');
    range = { from: 1000, size: 300 };
    await engine.syncSource('src-arbeitnow');

    expect(engine.getVacancies().total).toBe(588);
  });

  it.each(['src-jobicy', 'src-remoteok', 'src-workingnomads', 'remotive'])(
    'calls a reading of %s partial',
    async (id) => {
      vi.stubGlobal('fetch', async () =>
        json(id === 'src-remoteok' || id === 'src-workingnomads' ? [] : { jobs: [] }),
      );
      const remotive = async () => ({ items: [] }) as never;
      const reading = await buildMultiSourceFetcher(refuse, remotive, undefined, {
        sleep: async () => {},
      })(registered(id));

      expect(reading).toMatchObject({ partial: true });
    },
  );

  it.each([
    ['rss', 'https://feeds.example.org/jobs.rss', '<rss><channel></channel></rss>'],
    ['telegram', 'https://t.me/s/somechannel', '<html><body></body></html>'],
  ] as const)('calls every %s reading partial', async (type, targetUrl, body) => {
    vi.stubGlobal('fetch', async () => new Response(body, { status: 200 }));

    const reading = await fetcher()({ ...registered('src-jobicy'), id: 'src-x', type, targetUrl });

    expect(reading).toMatchObject({ partial: true });
  });

  it('leaves a full employer board as a full reading', async () => {
    vi.stubGlobal('fetch', async () => json({ jobs: [] }));

    const reading = await fetcher()({
      ...registered('src-jobicy'),
      id: 'ats-greenhouse-acme',
      targetUrl: 'https://boards-api.greenhouse.io/v1/boards/acme/jobs?content=true',
    });

    expect(Array.isArray(reading) || !reading.partial).toBe(true);
  });
});
