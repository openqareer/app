import { describe, expect, it } from 'vitest';
import { buildJsonVacancy } from '../jsonVacancyRecord';
import { MemoryVacancyPoolStore } from '../memoryVacancyPoolStore';
import { MultiSourceVacancyEngine } from '../multiSourceVacancyEngine';

/** B886: давно опубликованная вакансия, видная в обходе подтверждающей площадки, открыта. */
async function accepted(sourceId: string): Promise<number> {
  const pool = new MemoryVacancyPoolStore();
  const old = new Date(Date.now() - 200 * 24 * 60 * 60_000).toISOString();
  const vacancy = buildJsonVacancy({
    sourceId,
    context: { observedAt: new Date().toISOString(), sourceName: 'Test' },
    externalId: '1',
    title: 'Engineer',
    company: 'Acme',
    isRemote: false,
    description: 'Text',
    skills: [],
    url: 'https://example.com/1',
    publishedAt: old,
  });
  const engine = new MultiSourceVacancyEngine({
    sources: [
      {
        id: sourceId,
        name: 'Test',
        type: 'json_api',
        enabled: true,
        targetUrl: 'https://example.com',
        refreshIntervalMinutes: 60,
        itemsFoundTotal: 0,
        itemsActiveTotal: 0,
      },
    ],
    pool,
    fetcher: async () => ({ vacancies: [vacancy], partial: true }),
  } as ConstructorParameters<typeof MultiSourceVacancyEngine>[0]);
  await engine.syncSource(sourceId);
  return pool.countSourceSlice(sourceId).total;
}

describe('приём старых вакансий площадки', () => {
  it('JobTech берётся, площадка без подтверждения — нет', async () => {
    expect(await accepted('src-fh-jobtech')).toBe(1);
    expect(await accepted('src-fh-jobbankca')).toBe(0);
  });
});
