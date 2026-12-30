import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { listRemovalsPerDay, removalGroup, takeListRemovalRoom } from './listRemovalLimit';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import { memoryGoneStore } from './platforms/goneStore';

const DAY = 86_400_000;
const T0 = Date.UTC(2026, 11, 30);

const source = (id: string): VacancySourceConfig => ({
  id,
  name: id,
  type: 'json_api',
  enabled: true,
  targetUrl: `https://${id}.example.org/jobs`,
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
});

const job = (sourceId: string, key: string): UnifiedVacancy => ({
  id: `${sourceId}:${key}`,
  fingerprint: `${sourceId}-${key}`,
  title: `Engineer ${key}`,
  company: `Example ${sourceId}`,
  isRemote: false,
  description: 'Plan and run maintenance work on the site.',
  requiredSkills: [],
  url: `https://example.org/${sourceId}/${key}`,
  provenance: {
    sourceType: 'json_api',
    sourceId,
    sourceUrl: `https://example.org/${sourceId}/${key}`,
    observedAt: new Date(T0).toISOString(),
  },
  publishedAt: new Date(T0 - DAY).toISOString(),
  status: 'active',
});

/** Доска прочитана целиком, следующее полное чтение — без одной вакансии. */
async function readTwice(sourceId: string): Promise<string[]> {
  let keys = ['a', 'b', 'c', 'd'];
  const engine = new MultiSourceVacancyEngine({
    sources: [source(sourceId)],
    pool: new MemoryVacancyPoolStore(),
    fetcher: async () => keys.map((key) => job(sourceId, key)),
  });
  await engine.syncSource(sourceId);
  keys = ['a', 'b', 'c'];
  await engine.syncSource(sourceId);
  return engine
    .getVacancies()
    .items.map(({ id }) => id.split(':')[1]!)
    .sort();
}

describe('B911: предел снятий по списку доски', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('группы: JazzHR, GoHire и порция старых досок, остальные без предела', () => {
    expect(removalGroup('ats-jazzhr-acme', false)).toBe('jazzhr');
    expect(removalGroup('src-fh-gohire-acme', true)).toBe('gohire');
    expect(removalGroup('ats-greenhouse-acme', true)).toBe('aged');
    expect(removalGroup('ats-greenhouse-acme', false)).toBeUndefined();
  });

  it('по умолчанию 1 500, ноль и мусор останавливают', () => {
    expect(listRemovalsPerDay({})).toBe(1_500);
    expect(listRemovalsPerDay({ OPENQAREER_LIST_REMOVALS_PER_DAY: '0' })).toBe(0);
    expect(listRemovalsPerDay({ OPENQAREER_LIST_REMOVALS_PER_DAY: 'много' })).toBe(0);
  });

  it('доска, не поместившаяся в сутки, ждёт; у каждой группы свой счёт, завтра он новый', () => {
    const store = memoryGoneStore();
    const take = (group: 'jazzhr' | 'gohire', missing: number, nowMs = T0) =>
      takeListRemovalRoom(store, group, { sourceId: 'x', missing, nowMs });
    expect(take('jazzhr', 1_400)).toBe(true);
    expect(take('jazzhr', 101)).toBe(false);
    expect(take('jazzhr', 100)).toBe(true);
    expect(take('jazzhr', 0)).toBe(true);
    expect(take('jazzhr', 1)).toBe(false);
    expect(take('gohire', 1)).toBe(true);
    expect(take('jazzhr', 1, T0 + DAY)).toBe(true);
  });

  it('полное чтение JazzHR снимает пропавшую, пока предел не исчерпан', async () => {
    expect(await readTwice('ats-jazzhr-acme')).toEqual(['a', 'b', 'c']);
    vi.stubEnv('OPENQAREER_LIST_REMOVALS_PER_DAY', '0');
    expect(await readTwice('ats-jazzhr-held')).toEqual(['a', 'b', 'c', 'd']);
    expect(await readTwice('ats-greenhouse-acme')).toEqual(['a', 'b', 'c']);
  });
});
