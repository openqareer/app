import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import type { LinkProbeOutcome } from './linkLivenessProbe';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { DEFAULT_VACANCY_SOURCES } from './defaultVacancySources';
import { emptySourceObservations } from './sourceHealthVerdict';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { createClusterFromVacancy } from './vacancyDeduplicator';
import { resolveRowVacancyCluster } from './poolVacancyCluster';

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

function setup(
  row: UnifiedVacancy,
  outcome: LinkProbeOutcome,
  answer?: (url: string) => LinkProbeOutcome,
  readHoursAgo = 0,
) {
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
      lastReadingAt: new Date(Date.now() - readHoursAgo * HOUR).toISOString(),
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
      return answer ? answer(url) : outcome;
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

/** Две записи одной вакансии: главная и копия на другой странице. */
function glued(outcomes: Record<number, LinkProbeOutcome>) {
  const withKey = (row: UnifiedVacancy, externalId: string): UnifiedVacancy => ({
    ...row,
    provenance: { ...row.provenance, externalId },
  });
  const main = withKey(vacancy(1, 48), '1');
  const copy = withKey(vacancy(2, 48), '2');
  const t = setup(main, outcomes[1]!, (url) => outcomes[url.endsWith('/1') ? 1 : 2]!);
  t.pool.mergeSourceSlice('src-other', [main, copy]);
  const sources = [main, copy].flatMap((row) => createClusterFromVacancy(row).sources);
  const cluster = { ...t.cluster, sources, vacanciesCount: 2 };
  return { ...t, cluster };
}

describe('B909: склейка и уровни проверки', () => {
  it('главная снята, копия открыта — не закрыта, отклик видит только открытую', async () => {
    const t = glued({ 1: { status: 404 }, 2: { status: 200 } });
    expect(await t.engine.openedVacancyGone(t.cluster, true)).toBe(false);
    expect(t.asked).toHaveLength(2);
    const stored = {
      getActiveCluster: () => t.cluster,
      getVacancy: (id: string) => t.pool.getVacancy(id),
      isRecordRemoved: (id: string) => t.engine.isRecordRemoved(id),
    };
    const shown = resolveRowVacancyCluster(stored, t.cluster.id)!;
    expect(shown.sources.map((source) => source.sourceUrl)).toEqual([
      'https://jobs.example.com/2',
    ]);
    expect(shown.primaryUrl).toBe('https://jobs.example.com/2');
  });

  it('главная открыта — копию не спрашивает', async () => {
    const t = glued({ 1: { status: 200 }, 2: { status: 404 } });
    expect(await t.engine.openedVacancyGone(t.cluster, true)).toBe(false);
    expect(t.asked).toEqual(['https://jobs.example.com/1']);
  });

  it('сняты обе — закрыта', async () => {
    const t = glued({ 1: { status: 404 }, 2: { status: 404 } });
    expect(await t.engine.openedVacancyGone(t.cluster, true)).toBe(true);
  });

  it('человек: страница раньше списка — в списке есть, а страница 404, значит снята', async () => {
    const t = setup(vacancy(5, 48), { status: 404 }, undefined, 48);
    expect(await t.engine.openedVacancyGone(t.cluster, true)).toBe(true);
    expect(t.asked).toHaveLength(1);
  });

  it('человек: страница молчит — отвечает свежее чтение списка', async () => {
    const journal = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const t = setup(vacancy(7, 48), { status: 403 }, undefined, 48);
    expect(await t.engine.openedVacancyGone(t.cluster, true)).toBe(false);
    expect(t.asked).toHaveLength(1);
    expect(journal.mock.calls.flat().join()).not.toContain('vacancy_existence_unanswered');
    journal.mockRestore();
  });

  it('две одновременные проверки спрашивают площадку один раз', async () => {
    const t = setup(vacancy(8, 48), { status: 200 });
    await Promise.all([
      t.engine.openedVacancyGone(t.cluster, true),
      t.engine.openedVacancyGone(t.cluster, true),
    ]);
    expect(t.asked).toHaveLength(1);
  });

  it('ни один уровень не ответил — запись в журнале с площадкой, не снята', async () => {
    const journal = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const t = setup(vacancy(6, 48), { status: 403 });
    expect(await t.engine.openedVacancyGone(t.cluster, true)).toBe(false);
    expect(journal.mock.calls.flat().join()).toContain('vacancy_existence_unanswered');
    journal.mockRestore();
  });
});
