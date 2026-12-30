import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import type { LinkProbeOutcome } from './linkLivenessProbe';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { DEFAULT_VACANCY_SOURCES } from './defaultVacancySources';
import { emptySourceObservations } from './sourceHealthVerdict';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { createClusterFromVacancy } from './vacancyDeduplicator';

const HOUR = 3_600_000;
const stores: SqliteVacancyPoolStore[] = [];
afterEach(() => stores.splice(0).forEach((store) => store.close()));

function vacancy(n: number, seenHoursAgo: number): UnifiedVacancy {
  const at = new Date(Date.now() - seenHoursAgo * HOUR).toISOString();
  const url = `https://jobs.example.com/${n}`;
  return {
    id: `src-other:${n}`,
    fingerprint: `src-other:${n}`,
    title: 'Chief Operating Officer',
    company: `Компания ${n}`,
    description: '',
    requiredSkills: [],
    url,
    provenance: {
      sourceType: 'rss',
      sourceId: 'src-other',
      sourceUrl: url,
      observedAt: at,
    } as UnifiedVacancy['provenance'],
    publishedAt: at,
    status: 'active',
  };
}

function setup(row: UnifiedVacancy, outcome: LinkProbeOutcome) {
  const pool = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
  stores.push(pool);
  const base = DEFAULT_VACANCY_SOURCES[0]!;
  const source = { ...base, id: 'src-other', type: 'rss', enabled: true } as VacancySourceConfig;
  pool.saveSourceState({
    sourceId: source.id,
    lastStatus: 'healthy',
    itemsFoundTotal: 1,
    itemsActiveTotal: 1,
    observations: {
      ...emptySourceObservations(),
      lastReadingAt: new Date().toISOString(),
      lastReadingSucceeded: true,
    },
  });
  pool.mergeSourceSlice(source.id, [row]);
  const asked: string[] = [];
  const engine = new MultiSourceVacancyEngine({
    sources: [source],
    pool,
    linkProbe: async (url) => {
      asked.push(url);
      return outcome;
    },
  });
  return { engine, pool, asked, cluster: createClusterFromVacancy(row) };
}

describe('B909: живость до отклика для любой площадки', () => {
  it('без подтверждения больше суток — спрашивает площадку, снятую закрывает', async () => {
    const t = setup(vacancy(1, 48), { status: 404 });
    expect(await t.engine.openedVacancyGone(t.cluster, true)).toBe(true);
    expect(t.asked).toHaveLength(1);
    expect(t.pool.getVacancy('src-other:1')).toBeUndefined();
  });

  it('виденную за последние сутки не спрашивает', async () => {
    const t = setup(vacancy(2, 2), { status: 404 });
    expect(await t.engine.openedVacancyGone(t.cluster, true)).toBe(false);
    expect(t.asked).toEqual([]);
  });

  it('площадка отказала — не закрывает и повторно сразу не спрашивает', async () => {
    const t = setup(vacancy(3, 48), { status: 403 });
    expect(await t.engine.openedVacancyGone(t.cluster, true)).toBe(false);
    expect(await t.engine.openedVacancyGone(t.cluster, true)).toBe(false);
    expect(t.asked).toHaveLength(1);
    expect(t.pool.getVacancy('src-other:3')).toBeDefined();
  });

  it('выключено — прежнее правило: только не виденные 30 дней', async () => {
    const t = setup(vacancy(4, 48), { status: 404 });
    expect(await t.engine.openedVacancyGone(t.cluster)).toBe(false);
    expect(t.asked).toEqual([]);
  });
});
