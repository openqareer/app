import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { closesByPageOnly } from './pageConfirmedRemoval';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { freshnessWindow } from './vacancyPoolQuery';

const ID = 'ats-jobappnetwork-12939';
const DAY = 24 * 60 * 60 * 1000;
const TEXT = 'Full description of the role. '.repeat(12);
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  stores.splice(0).forEach((store) => store.close());
});

function vacancy(n: number, ageDays = 90, description = TEXT): UnifiedVacancy {
  const url = `https://apply.jobappnetwork.com/postings/${n}`;
  return {
    id: `${ID}:${n}`,
    fingerprint: `fp-${n}`,
    title: `Crew member ${n}`,
    company: `Company ${n}`,
    description,
    requiredSkills: [],
    url,
    provenance: {
      sourceType: 'json_api',
      sourceId: ID,
      sourceUrl: url,
      externalId: String(n),
      observedAt: new Date().toISOString(),
    },
    publishedAt: new Date(Date.now() - ageDays * DAY).toISOString(),
    status: 'active',
  };
}

/** Доска читается целиком: `listed` — что она называет сейчас. */
function setup(listed: UnifiedVacancy[]) {
  const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
  stores.push(pool);
  const engine = new MultiSourceVacancyEngine({
    pool,
    recluster: { mode: 'keyed', batchSize: 500 },
    sources: [
      {
        id: ID,
        name: 'JobAppNetwork',
        type: 'json_api',
        enabled: true,
        targetUrl: 'https://apply.jobappnetwork.com/',
        refreshIntervalMinutes: 1,
        itemsFoundTotal: 0,
        itemsActiveTotal: 0,
      },
    ],
    fetcher: async () => [...listed],
  });
  const stored = () =>
    pool
      .loadVacancies(freshnessWindow())
      .map(({ id }) => Number(id.split(':')[1]))
      .sort((a, b) => a - b);
  return { engine, stored };
}

describe('доска, впервые прочитанная целиком: HRMOS и JobAppNetwork (B886)', () => {
  it('без ключа старые не берутся, свежие берутся', async () => {
    const { engine, stored } = setup([vacancy(1), vacancy(2, 1)]);
    await engine.syncSource(ID);
    expect(stored()).toEqual([2]);
  });

  it('с ключом старые идут порцией, взятая остаётся, пока другие ждут очереди', async () => {
    vi.stubEnv('OPENQAREER_ATS_OPEN_AGE', 'jobappnetwork');
    vi.stubEnv('OPENQAREER_ATS_OPEN_AGE_PORTION', '1');
    vi.stubEnv('OPENQAREER_ATS_ABSENCE_REMOVAL', 'jobappnetwork');
    const listed = [vacancy(1), vacancy(2)];
    const { engine, stored } = setup(listed);

    await engine.syncSource(ID);
    await engine.syncSource(ID);
    expect(stored()).toEqual([1]);

    // Выключенный ключ и пропавший текст уже взятую не снимают.
    vi.stubEnv('OPENQAREER_ATS_OPEN_AGE', 'off');
    listed[0] = vacancy(1, 90, 'Crew member 1');
    await engine.syncSource(ID);
    expect(stored()).toEqual([1]);
  });

  it('пропавшие из полного списка не снимаются, пока снятие не разрешено', async () => {
    const listed = [vacancy(1, 1), vacancy(2, 1)];
    const { engine, stored } = setup(listed);
    await engine.syncSource(ID);

    listed.pop();
    await engine.syncSource(ID);
    expect(stored()).toEqual([1, 2]);

    vi.stubEnv('OPENQAREER_ATS_ABSENCE_REMOVAL', 'hrmos, jobappnetwork');
    await engine.syncSource(ID);
    expect(stored()).toEqual([1]);
  });

  it('остальные доски снимают по списку, как раньше', () => {
    expect(closesByPageOnly('ats-jobappnetwork-1', {})).toBe(true);
    expect(closesByPageOnly('ats-hrmos-acme', {})).toBe(true);
    expect(closesByPageOnly('ats-greenhouse-acme', {})).toBe(false);
  });
});
