import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { admitOpenAge, hasFullText, openAgeApplies } from './atsOpenAge';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { freshnessWindow } from './vacancyPoolQuery';

const ID = 'ats-helixjobs-1665';
const DAY = 24 * 60 * 60 * 1000;
const TEXT = 'Full description of the role. '.repeat(12);
const stores: SqliteVacancyPoolStore[] = [];

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  stores.splice(0).forEach((store) => store.close());
});

function vacancy(n: number, description = TEXT): UnifiedVacancy {
  const url = `https://helixjobs.com/_/jobad?prj=${n}`;
  return {
    id: `${ID}:${n}`,
    fingerprint: `fp-${n}`,
    title: `Engineer ${n}`,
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
    publishedAt: new Date(Date.now() - 90 * DAY).toISOString(),
    status: 'active',
  };
}

function setup(vacancies: UnifiedVacancy[]) {
  const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
  stores.push(pool);
  const engine = new MultiSourceVacancyEngine({
    pool,
    recluster: { mode: 'keyed', batchSize: 500 },
    sources: [
      {
        id: ID,
        name: 'Helixjobs',
        type: 'json_api',
        enabled: true,
        targetUrl: 'https://helixjobs.com/',
        refreshIntervalMinutes: 1,
        itemsFoundTotal: 0,
        itemsActiveTotal: 0,
      },
    ],
    fetcher: async () => ({ vacancies, partial: true }),
  });
  const stored = () =>
    pool
      .loadVacancies(freshnessWindow())
      .map(({ id }) => id)
      .sort();
  return { engine, pool, stored };
}

describe('неполное чтение доски: возраст не прячет открытую вакансию с текстом', () => {
  it('площадка не названа — старые не берутся', async () => {
    const { engine, stored } = setup([vacancy(1)]);
    await engine.syncSource(ID);
    expect(stored()).toEqual([]);
  });

  it('названная площадка: берётся только с полным текстом, остальное считается', async () => {
    vi.stubEnv('OPENQAREER_ATS_OPEN_AGE', 'inhire, helixjobs');
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const { engine, stored } = setup([vacancy(1), vacancy(2, 'Engineer 2')]);

    await engine.syncSource(ID);

    expect(stored()).toEqual([`${ID}:1`]);
    const line = info.mock.calls
      .map(([text]) => String(text))
      .find((t) => t.includes('ats_open_age'));
    expect(JSON.parse(line!)).toMatchObject({ taken: 1, noText: 1, deferred: 0 });
  });

  it('новые сверх суточной порции ждут, уже взятые порцию не тратят', async () => {
    vi.stubEnv('OPENQAREER_ATS_OPEN_AGE', 'helixjobs');
    vi.stubEnv('OPENQAREER_ATS_OPEN_AGE_PORTION', '2');
    const { engine, stored } = setup([vacancy(1), vacancy(2), vacancy(3)]);

    await engine.syncSource(ID);
    await engine.syncSource(ID);

    expect(stored()).toHaveLength(2);
  });

  it('меньше 12 ГиБ свободного диска — новые не берутся', () => {
    const database = new DatabaseSync(':memory:');
    database.exec('CREATE TABLE vacancy_pool (id TEXT PRIMARY KEY)');
    database.exec('CREATE TABLE vacancy_pool_gone (id TEXT PRIMARY KEY)');
    database.exec("INSERT INTO vacancy_pool VALUES ('stored')");

    const answer = admitOpenAge(database, ['stored', 'new'], {
      portion: 10,
      nowMs: 0,
      freeMb: 12 * 1024 - 1,
    });
    database.close();

    expect([...answer.admitted]).toEqual(['stored']);
    expect(answer).toMatchObject({ taken: 0, deferred: 1, portionLeft: 0 });
  });

  it('снятая по странице не возвращается и порцию не тратит, пока доска держит её в списке', async () => {
    vi.stubEnv('OPENQAREER_ATS_OPEN_AGE', 'helixjobs');
    vi.stubEnv('OPENQAREER_ATS_OPEN_AGE_PORTION', '1');
    const listed = [vacancy(1)];
    const { engine, pool, stored } = setup(listed);
    await engine.syncSource(ID);

    pool.markExpired([`${ID}:1`], new Date().toISOString());
    await engine.syncSource(ID);
    expect(stored()).toEqual([]);

    // Уборка вычищенных: от записи остаётся только отметка о смерти.
    const database = pool.transactionDatabase();
    database.exec(
      `INSERT INTO vacancy_pool_gone (id, expired_at, first_seen_ms, record)
       SELECT id, expired_at, 0, '{}' FROM vacancy_pool WHERE expired_at IS NOT NULL;
       DELETE FROM vacancy_pool_index WHERE id = '${ID}:1';
       DELETE FROM vacancy_pool WHERE id = '${ID}:1';`,
    );
    vi.stubEnv('OPENQAREER_ATS_OPEN_AGE_PORTION', '2');
    listed.push(vacancy(2));
    await engine.syncSource(ID);

    expect(stored()).toEqual([`${ID}:2`]);
  });

  it('площадка берётся по имени из адреса источника, текст — не короче двухсот знаков', () => {
    const env = { OPENQAREER_ATS_OPEN_AGE: 'helixjobs' };
    expect(openAgeApplies(ID, env)).toBe(true);
    expect(openAgeApplies('ats-hrmos-acme', env)).toBe(false);
    expect(openAgeApplies('src-fh-helixjobs', env)).toBe(false);
    expect(hasFullText(vacancy(1, '<p>short</p>'))).toBe(false);
  });
});
