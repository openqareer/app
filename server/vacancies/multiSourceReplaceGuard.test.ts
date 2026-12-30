import { describe, expect, it } from 'vitest';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';

// 27.10: one Indeed reading of 534 records replaced a slice of 170 K. A
// replace that would wipe most of a large slice is refused and merged.
function vacancies(count: number, offset = 0): UnifiedVacancy[] {
  const now = new Date().toISOString();
  return Array.from({ length: count }, (_, index) => {
    const id = `guard-${offset + index}`;
    return {
      id,
      fingerprint: `fp-${id}`,
      title: `Engineer ${offset + index}`,
      company: `Company ${offset + index}`,
      description: 'A role',
      requiredSkills: [],
      url: `https://guard.test/${id}`,
      provenance: {
        sourceType: 'direct' as const,
        sourceId: 'guard-source',
        sourceUrl: `https://guard.test/${id}`,
        externalId: id,
        observedAt: now,
      },
      publishedAt: now,
      status: 'active' as const,
    };
  });
}

function engineReading(
  readings: UnifiedVacancy[][],
  id = 'guard-source',
): MultiSourceVacancyEngine {
  let round = 0;
  return new MultiSourceVacancyEngine({
    sources: [
      {
        id,
        name: 'Guard',
        type: 'direct',
        enabled: true,
        targetUrl: 'https://guard.test',
        refreshIntervalMinutes: 1,
        itemsFoundTotal: 0,
        itemsActiveTotal: 0,
      },
    ],
    recluster: { mode: 'sync' },
    fetcher: async () => readings[round++] ?? [],
  });
}

describe('replace guard for a source slice', () => {
  it('refuses a full reading that would remove most of a large slice and merges it instead', async () => {
    const engine = engineReading([vacancies(400), vacancies(10, 1_000)]);
    await engine.syncSource('guard-source');
    const outcome = await engine.syncSource('guard-source');

    expect(outcome.status).toBe('healthy');
    expect(outcome.replaceRefused).toEqual({ existing: 400, fetched: 10 });
    expect(engine.getSources().find((s) => s.id === 'guard-source')?.itemsFoundTotal).toBe(410);
  });

  it('still replaces when the reading keeps most of the slice', async () => {
    const engine = engineReading([vacancies(400), vacancies(300)]);
    await engine.syncSource('guard-source');
    const outcome = await engine.syncSource('guard-source');

    expect(outcome.replaceRefused).toBeUndefined();
    expect(engine.getSources().find((s) => s.id === 'guard-source')?.itemsFoundTotal).toBe(300);
  });
});

/** B886: 22.12 так обнулились 1 683 сайта компаний, вакансии на них оставались открыты. */
describe('пустое чтение сайта компании', () => {
  const read = async (id: string) => {
    const engine = engineReading([vacancies(5), []], id);
    await engine.syncSource(id);
    const outcome = await engine.syncSource(id);
    return { outcome, left: engine.getSources().find((s) => s.id === id)?.itemsFoundTotal };
  };

  it('не снимает вакансии: страница могла не открыться', async () => {
    const { outcome, left } = await read('src-company-site-acme');
    expect(outcome.status).toBe('healthy');
    expect(outcome.replaceRefused).toEqual({ existing: 5, fetched: 0 });
    expect(left).toBe(5);
  });

  it('доска работодателя с нулём вакансий тоже никого не снимает: снимет страница (B985)', async () => {
    const { outcome, left } = await read('ats-greenhouse-acme');
    expect(outcome.replaceRefused).toEqual({ existing: 5, fetched: 0 });
    expect(left).toBe(5);
  });

  it('сайт, у которого в чтении одна вакансия, остальные не снимает: их спросит проверка страницы', async () => {
    const id = 'src-company-site-acme';
    const engine = engineReading([vacancies(5), vacancies(1)], id);
    await engine.syncSource(id);
    await engine.syncSource(id);
    expect(engine.getSources().find((s) => s.id === id)?.itemsFoundTotal).toBe(5);
  });
});
