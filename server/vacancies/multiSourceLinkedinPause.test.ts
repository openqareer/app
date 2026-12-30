import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { LinkedinPaused } from './linkedinGuestBudget';
import { fetchLinkedinCompanyVacancies, linkedinRateLimited } from './linkedinCompanyGuestAdapter';
import { MultiSourceVacancyEngine, type SourceReading } from './multiSourceVacancyEngine';

const company = (id: string): VacancySourceConfig => ({
  id,
  name: `${id} (LinkedIn)`,
  type: 'json_api',
  addressStatus: 'live',
  enabled: true,
  targetUrl: 'https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?f_C=1',
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
  linkedinOrgId: '1',
});

type Read = () => UnifiedVacancy[] | SourceReading;

function setup(reads: Record<string, Read>) {
  const read: string[] = [];
  const engine = new MultiSourceVacancyEngine({
    sources: Object.keys(reads).map(company),
    fetcher: async (source) => {
      read.push(source.id);
      return reads[source.id]!();
    },
  });
  const source = (id: string) => engine.getSources().find((item) => item.id === id)!;
  return { engine, read, source };
}

const paused: Read = () => {
  throw new LinkedinPaused(Date.now() + 60_000, Date.now());
};
const ownRefusal: Read = () => {
  throw linkedinRateLimited(new Response(null, { status: 429 }));
};

describe('чтение компаний LinkedIn и отказ площадки (B911)', () => {
  it('пауза — не попытка: ни времени, ни неудачи; после неё источник читается снова', async () => {
    let answer: Read = paused;
    const { engine, source } = setup({ 'src-company-li-a': () => answer() });
    const [first] = await engine.syncDue();
    expect(first?.status).toBe('paused');
    expect(source('src-company-li-a').lastSyncAt).toBeUndefined();
    expect(engine.getScheduler().failureStreak('src-company-li-a')).toBe(0);
    expect(engine.getLastTickStats().linkedin).toEqual({ paused: 1, full: 0, partial: 0 });
    answer = () => [];
    expect((await engine.syncDue())[0]?.status).toBe('healthy');
  });

  it('собственный 429 уводит в конец очереди, но в неудачные не записывает', async () => {
    const { engine, source } = setup({ 'src-company-li-a': ownRefusal });
    const [outcome] = await engine.syncDue();
    expect(outcome?.status).toBe('error');
    expect(source('src-company-li-a').lastSyncAt).toBeDefined();
    expect(engine.getScheduler().failureStreak('src-company-li-a')).toBe(0);
  });

  it('частичное чтение считается отдельно', async () => {
    const { engine } = setup({ 'src-company-li-a': () => ({ vacancies: [], partial: true }) });
    await engine.syncDue();
    expect(engine.getLastTickStats().linkedin).toEqual({ paused: 0, full: 0, partial: 1 });
  });
});

describe('429 посреди списка компании (B911)', () => {
  const card = (id: number) =>
    `<li><div data-entity-urn="urn:li:jobPosting:${id}"><span class="sr-only">Role</span></div></li>`;
  const page = Array.from({ length: 10 }, (_, i) => card(i + 1)).join('');
  const target = { slug: 'a', company: 'A', organizationId: '1' };
  const pages = (...answers: Response[]) =>
    (async () => answers.shift()!) as unknown as typeof fetch;

  it('на второй странице отдаёт прочитанное как частичное', async () => {
    let partial = false;
    const vacancies = await fetchLinkedinCompanyVacancies(target, {
      customFetch: pages(new Response(page), new Response('', { status: 429 })),
      onPartial: () => {
        partial = true;
      },
    });
    expect(partial).toBe(true);
    expect(vacancies).toHaveLength(10);
  });

  it('на первой странице по-прежнему отказ', async () => {
    const reading = fetchLinkedinCompanyVacancies(target, {
      customFetch: pages(new Response('', { status: 429 })),
    });
    await expect(reading).rejects.toThrow('429');
  });
});
