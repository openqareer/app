import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';

const BOARD = 'ats-careerplug-acme';
const cleanup: Array<() => void> = [];

afterEach(() => {
  cleanup.splice(0).forEach((close) => close());
  vi.restoreAllMocks();
});

function vacancy(key: string): UnifiedVacancy {
  const now = new Date().toISOString();
  return {
    id: key,
    fingerprint: `fp-${key}`,
    title: `Engineer ${key}`,
    company: `Company ${key}`,
    description: 'A role',
    requiredSkills: [],
    url: `https://acme.careerplug.com/jobs/${key}`,
    provenance: {
      sourceType: 'json_api',
      sourceId: BOARD,
      sourceUrl: 'https://acme.careerplug.com/jobs',
      externalId: key,
      observedAt: now,
    },
    publishedAt: now,
    status: 'active',
  };
}

function setup(readings: string[][]) {
  const directory = mkdtempSync(join(tmpdir(), 'empty-holds-'));
  const pool = new SqliteVacancyPoolStore({ databasePath: join(directory, 'pool.db') });
  cleanup.push(() => {
    pool.close();
    rmSync(directory, { recursive: true, force: true });
  });
  let round = 0;
  const engine = new MultiSourceVacancyEngine({
    sources: [
      {
        id: BOARD,
        name: 'Acme',
        type: 'json_api',
        enabled: true,
        targetUrl: 'https://acme.careerplug.com/jobs',
        refreshIntervalMinutes: 60,
        itemsFoundTotal: 0,
        itemsActiveTotal: 0,
      },
    ],
    pool,
    recluster: { mode: 'keyed', batchSize: 100 },
    fetcher: async () => (readings[round++] ?? []).map(vacancy),
  });
  const ids = () =>
    pool
      .loadSourceLinks(BOARD)
      .map(({ id }) => id)
      .sort();
  return { engine, ids };
}

describe('пустое чтение доски ничего не снимает (B985)', () => {
  it('вакансии остаются, отметка ставится, в журнале видно, сколько удержано', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const { engine, ids } = setup([['1', '2', '3'], []]);
    await engine.syncSource(BOARD);

    const outcome = await engine.syncSource(BOARD);

    expect(ids()).toEqual(['1', '2', '3']);
    expect(outcome.replaceRefused).toEqual({ existing: 3, fetched: 0 });
    expect(engine.getSources()[0]!.lastErrorMessage).toMatch(/^empty_reading n=1 open=3/);
    expect(info.mock.calls.map(([line]) => String(line))).toContain(
      JSON.stringify({ event: 'empty_reading_held', sourceId: BOARD, held: 3 }),
    );
  });

  it('следующее непустое чтение снимает пропавших как обычно', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    const { engine, ids } = setup([['1', '2', '3'], [], ['2']]);
    await engine.syncSource(BOARD);
    await engine.syncSource(BOARD);

    await engine.syncSource(BOARD);

    expect(ids()).toEqual(['2']);
    expect(engine.getSources()[0]!.lastErrorMessage).toBeUndefined();
  });
});
