import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy, VacancySourceConfig } from '../domain/unifiedVacancy';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';

const source = (id: string): VacancySourceConfig => ({
  id,
  name: 'Board',
  type: 'json_api',
  enabled: true,
  targetUrl: 'https://board.example/api',
  refreshIntervalMinutes: 60,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
});

const card = (sourceId: string, index: number): UnifiedVacancy => ({
  id: `${sourceId}:${index}`,
  fingerprint: `fp-${index}`,
  title: `Role ${index}`,
  company: 'Company',
  description: '',
  requiredSkills: [],
  url: `https://board.example/${index}`,
  provenance: {
    sourceType: 'json_api',
    sourceId,
    sourceUrl: `https://board.example/${index}`,
    observedAt: new Date().toISOString(),
  },
  publishedAt: new Date().toISOString(),
  status: 'active',
});

/** Два полных чтения: во втором вакансии 2 в списке уже нет. */
async function idsAfterOneDisappeared(sourceId: string): Promise<string[]> {
  const pool = new MemoryVacancyPoolStore();
  let listed = [0, 1, 2];
  const engine = new MultiSourceVacancyEngine({
    sources: [source(sourceId)],
    pool,
    fetcher: async () => listed.map((index) => card(sourceId, index)),
  });
  await engine.syncSource(sourceId);
  listed = [0, 1];
  await engine.syncSource(sourceId);
  return pool
    .loadSourceLinks(sourceId)
    .map((link) => link.id)
    .sort();
}

describe('B911: пропажа из списка Oracle не снимает вакансию', () => {
  it.each(['ats-oracle-x.fa.ocs.oraclecloud.com/CX', 'src-fh-oracle-x-cx'])(
    '%s: пропавшая остаётся до проверки карточки',
    async (id) => {
      expect(await idsAfterOneDisappeared(id)).toEqual([`${id}:0`, `${id}:1`, `${id}:2`]);
    },
  );

  it('другие доски снимают пропавшую, как прежде', async () => {
    const id = 'ats-greenhouse-x';
    expect(await idsAfterOneDisappeared(id)).toEqual([`${id}:0`, `${id}:1`]);
  });
});
