import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import type { LinkProbeOutcome } from './linkLivenessProbe';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const PLUG = 'ats-careerplug-acme';
const OTHER = 'ats-lever-acme';
const DAY = 86_400_000;
const HOUR = 3_600_000;

afterEach(() => vi.restoreAllMocks());

function vacancy(sourceId: string, n: number, ageMs: number): UnifiedVacancy {
  const host = sourceId === PLUG ? 'acme.careerplug.com' : 'jobs.example';
  const url = `https://${host}/jobs/${3_600_000 + n}`;
  const seen = new Date(Date.now() - ageMs).toISOString();
  return {
    id: `v-${n}`,
    fingerprint: `v-${n}`,
    title: `Engineer ${n}`,
    company: `Company ${n}`,
    description: 'text',
    requiredSkills: [],
    url,
    provenance: { sourceType: 'json_api', sourceId, sourceUrl: url, observedAt: seen },
    publishedAt: new Date().toISOString(),
    status: 'active',
  };
}

interface Listing {
  /** Номера и давность: чем старше, тем дольше вакансию не видели. */
  readonly listed?: readonly (readonly [number, number])[];
  readonly partial?: boolean;
  readonly error?: string;
}

function board(sourceId: string, page: () => LinkProbeOutcome = () => ({ status: 404 })) {
  vi.spyOn(console, 'info').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
  let listing: Listing = {};
  const engine = new MultiSourceVacancyEngine({
    sources: [
      {
        id: sourceId,
        name: 'Acme',
        type: 'json_api',
        enabled: true,
        targetUrl: 'https://acme.example/jobs',
        refreshIntervalMinutes: 60,
        itemsFoundTotal: 0,
        itemsActiveTotal: 0,
      },
    ],
    pool,
    fetcher: async () => {
      if (listing.error) throw new Error(listing.error);
      const rows = (listing.listed ?? []).map(([n, age]) => vacancy(sourceId, n, age));
      return listing.partial ? { vacancies: rows, partial: true } : rows;
    },
    linkProbe: async () => page(),
  });
  let at = Date.now() - 10 * HOUR;
  const read = async (next: Listing) => {
    listing = next;
    await engine.syncSource(sourceId, undefined, (at += HOUR));
  };
  const alive = (n: number) => pool.getVacancy(`v-${n}`) !== undefined;
  return { engine, pool, read, alive };
}

const BOTH: Listing = {
  listed: [
    [1, 0],
    [2, 2 * DAY],
  ],
};
const FIRST_ONLY: Listing = { listed: [[1, 0]] };

describe('B985: отсутствие в списке CareerPlug вакансию не снимает', () => {
  it.each([
    ['полное чтение', FIRST_ONLY],
    ['частичное чтение', { ...FIRST_ONLY, partial: true }],
    ['пустое чтение', { listed: [] }],
  ])('пропала — %s — и осталась', async (_name, next) => {
    const { read, alive } = board(PLUG);
    await read(BOTH);
    await read(next);

    expect([alive(1), alive(2)]).toEqual([true, true]);
  });

  it('на другой площадке пропавшая из полного чтения снимается как прежде', async () => {
    const { read, alive } = board(OTHER);
    await read(BOTH);
    await read(FIRST_ONLY);

    expect([alive(1), alive(2)]).toEqual([true, false]);
  });

  it.each([
    [PLUG, true],
    [OTHER, false],
  ])('%s: три 404 подряд на список — вакансии остались: %s', async (sourceId, kept) => {
    const { read, alive } = board(sourceId);
    await read(BOTH);
    for (let n = 0; n < 3; n += 1) await read({ error: 'vacancy_source_unreachable: 404' });

    expect(alive(2)).toBe(kept);
  });

  it.each([404, 410])('пропавшую снимает ответ %s её страницы', async (status) => {
    const { engine, read, alive } = board(PLUG, () => ({ status }));
    await read(BOTH);
    await read(FIRST_ONLY);

    expect(await engine.probeUnseenEmployerLinks()).toMatchObject({ checked: 1, gone: 1 });
    expect([alive(1), alive(2)]).toEqual([true, false]);
  });

  it('переход на главную пропавшую не снимает', async () => {
    const { engine, read, alive } = board(PLUG, () => ({ status: 302, location: '/' }));
    await read(BOTH);
    await read(FIRST_ONLY);

    expect(await engine.probeUnseenEmployerLinks()).toMatchObject({ checked: 1, unknown: 1 });
    expect(alive(2)).toBe(true);
  });

  it.each([
    [PLUG, true],
    [OTHER, false],
  ])('%s: семь дней не видели при полном чтении — осталась: %s', async (sourceId, kept) => {
    const { pool, read, alive } = board(sourceId);
    await read({ listed: [[2, 10 * DAY]] });
    pool
      .transactionDatabase()
      .prepare(
        `INSERT INTO company_placement
           (placement_id, type, priority, source_id, last_full_read_at, discovered_by, updated_at)
         VALUES (?1, 'ats', 1, ?1, ?2, 'test', ?2)`,
      )
      .run(sourceId, Date.now());

    pool.prune([sourceId]);

    expect(alive(2)).toBe(kept);
  });
});
