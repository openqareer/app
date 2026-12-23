import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { createB640Harness } from '../testHelpers/b640VacancyHarness';
import { MemoryVacancyPoolStore } from '../vacancies/memoryVacancyPoolStore';
import { createClusterFromVacancy } from '../vacancies/vacancyDeduplicator';
import { forgetMatchedListsForTests } from './matchedVacancyList';

const record = (n: number, location: string) =>
  ({
    id: `src-hh-search:${n}`,
    fingerprint: `f${n}`,
    title: 'Директор по данным',
    company: 'Ромашка',
    location,
    description: 'Платформа данных',
    requiredSkills: [],
    isRemote: false,
    url: `https://hh.ru/vacancy/${n}`,
    publishedAt: '2026-12-01T00:00:00.000Z',
    status: 'active',
    provenance: {
      sourceType: 'json_api',
      sourceId: 'src-hh-search',
      externalId: String(n),
      sourceUrl: `https://hh.ru/vacancy/${n}`,
      observedAt: '2026-12-02T00:00:00.000Z',
    },
  }) as UnifiedVacancy;

const RECORDS = [record(111, 'Москва'), record(222, 'Казань')];
const ROW = 'cluster-src-hh-search:111';
const founder = createClusterFromVacancy(RECORDS[0]!);
const STORED = { ...founder, sources: RECORDS.map((item) => item.provenance), vacanciesCount: 2 };
const PLACES = [
  { city: 'Москва', location: 'Москва', vacancyId: ROW },
  { city: 'Казань', location: 'Казань', vacancyId: 'cluster-src-hh-search:222' },
];

const stored = new MemoryVacancyPoolStore();
stored.replaceSourceSlice('src-hh-search', RECORDS);
stored.saveClusters([STORED]);

const closers: Array<() => Promise<void>> = [];
afterEach(async () => {
  forgetMatchedListsForTests();
  for (const close of closers.splice(0)) await close();
});

async function setup() {
  const harness = await createB640Harness({
    // Профиль оставил в подборке только московскую запись — города называются по всей карточке.
    pool: () => [
      {
        cluster: founder,
        explanation: {
          clusterId: ROW,
          roleMatch: 'target',
          matchingPoints: [],
          missingPoints: [],
          summary: '',
          calculatedAt: '2026-12-02T00:00:00.000Z',
        },
      } as never,
    ],
    engine: {
      getVacancy: (id: string) => RECORDS.find((item) => item.id === id),
      getActiveCluster: () => STORED,
      clusterSiblings: (seeds: readonly string[], own?: readonly string[]) =>
        stored.clusterSiblings(seeds, own),
    },
  });
  closers.push(harness.close);
  return harness;
}

describe('B879: города в ответах b640', () => {
  it('карточка называет все города с записью каждого', async () => {
    const h = await setup();
    const response = await h.get(
      `/api/v1/candidate/b640/vacancies/${encodeURIComponent(ROW)}`,
      'flagged.test',
    );
    expect(response.json().data.cluster.places).toEqual(PLACES);
  });

  it('строка списка называет те же города', async () => {
    const h = await setup();
    const response = await h.get('/api/v1/candidate/b640/matched-vacancies', 'flagged.test');
    expect(response.json().data[0].cluster.places).toEqual(PLACES);
  });
});
