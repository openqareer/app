import { describe, expect, it } from 'vitest';
import { buildLocationTree } from '../../shared/locationTree';
import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { MemoryVacancyPoolStore } from './memoryVacancyPoolStore';
import { withinCareerGeography } from './careerGeography';
import { withCardPlaces, withRuntimePlaces, type PlaceEngine } from './clusterPlaces';
import { filterMatchedVacancies, matchedVacanciesQuerySchema } from './matchedVacancyFilters';
import { buildMatchedVacancyFacets } from './matchedVacancyFacets';
import type { MatchedVacancyItem } from './multiSourceVacancyEngine';
import { clusterVacancies } from './vacancyDeduplicator';
import { markGeography } from './vacancyGeography';

function record(n: number, location: string, over: Partial<UnifiedVacancy> = {}): UnifiedVacancy {
  const url = `https://hh.ru/vacancy/${n}`;
  return {
    id: `src-hh-search:${n}`,
    fingerprint: `f${n}`,
    title: 'Менеджер по продажам',
    company: 'Ромашка',
    location,
    description: 'Продажи',
    requiredSkills: [],
    isRemote: false,
    url,
    publishedAt: '2026-12-01T00:00:00.000Z',
    status: 'active',
    provenance: {
      sourceType: 'json_api',
      sourceId: 'src-hh-search',
      externalId: String(n),
      sourceUrl: url,
      observedAt: '2026-12-02T00:00:00.000Z',
    },
    ...over,
  } as UnifiedVacancy;
}

const MOSCOW = record(1, 'Москва');
const KAZAN = record(2, 'Казань');
const SPB = record(3, 'Санкт-Петербург');

function engineOf(records: readonly UnifiedVacancy[], stored: VacancyCluster): PlaceEngine {
  const pool = new MemoryVacancyPoolStore();
  pool.mergeSourceSlice('src-hh-search', records);
  pool.saveClusters([stored]);
  return { clusterSiblings: (seeds, own) => pool.clusterSiblings(seeds, own) };
}

const item = (cluster: VacancyCluster): MatchedVacancyItem =>
  ({
    cluster,
    explanation: {
      clusterId: cluster.id,
      roleMatch: 'target',
      matchingPoints: [],
      missingPoints: [],
    },
  }) as unknown as MatchedVacancyItem;

function merged(records: readonly UnifiedVacancy[]): VacancyCluster {
  const clusters = withRuntimePlaces(clusterVacancies([...records]), records);
  expect(clusters).toHaveLength(1);
  return clusters[0]!;
}

describe('B879: города кластера', () => {
  it('два города — оба названы, у каждого своя запись', () => {
    expect(merged([MOSCOW, KAZAN]).places).toEqual([
      { city: 'Москва', location: 'Москва', vacancyId: 'cluster-src-hh-search:1' },
      { city: 'Казань', location: 'Казань', vacancyId: 'cluster-src-hh-search:2' },
    ]);
  });

  it('один город в разных написаниях — поля нет, как раньше', () => {
    expect(merged([MOSCOW, record(4, 'Moscow'), record(5, 'Россия, Москва')])).not.toHaveProperty(
      'places',
    );
    expect(merged([MOSCOW])).not.toHaveProperty('places');
    expect(merged([MOSCOW, record(6, 'Россия')])).not.toHaveProperty('places');
  });

  it('карточка: удалённая из пула (B878), снятая и архивная записи в выбор не попадают', () => {
    const stored = merged([MOSCOW, KAZAN, SPB]);
    const archived = record(3, 'Санкт-Петербург', { status: 'archived' });
    const names = (engine: PlaceEngine, closed?: ReadonlySet<string>) =>
      withCardPlaces(engine, stored, closed).places?.map((place) => place.city);
    expect(names(engineOf([MOSCOW, KAZAN], stored))).toEqual(['Москва', 'Казань']);
    expect(names(engineOf([MOSCOW, KAZAN, archived], stored))).toEqual(['Москва', 'Казань']);
    expect(names(engineOf([MOSCOW, KAZAN, SPB], stored), new Set(['src-hh-search:2']))).toEqual([
      'Москва',
      'СПб',
    ]);
    expect(withCardPlaces(engineOf([MOSCOW], stored), stored)).not.toHaveProperty('places');
  });

  it('строка списка называет города всей карточки, даже если профиль оставил одну запись', () => {
    const stored = merged([MOSCOW, KAZAN]);
    const row = clusterVacancies([MOSCOW])[0]!;
    const shown = withCardPlaces(engineOf([MOSCOW, KAZAN], stored), row);
    expect(shown.places?.map((place) => place.city)).toEqual(['Москва', 'Казань']);
  });

  it('запись с другой должностью в плохой склейке город не даёт', () => {
    const stored = merged([MOSCOW, KAZAN]);
    const other = record(2, 'Казань', { title: 'Курьер' });
    expect(withCardPlaces(engineOf([MOSCOW, other], stored), stored)).not.toHaveProperty('places');
  });
});

describe('B879: фильтры находят кластер по любому его городу', () => {
  const cluster = merged([MOSCOW, KAZAN]);

  it('фильтр «Локации» и условия «Карьеры»', () => {
    const rows = [item(cluster)];
    expect(
      filterMatchedVacancies(rows, matchedVacanciesQuerySchema.parse({ place: ['Казань'] }), []),
    ).toHaveLength(1);
    expect(
      filterMatchedVacancies(rows, matchedVacanciesQuerySchema.parse({ place: ['Тверь'] }), []),
    ).toHaveLength(0);
    const geography = {
      labels: ['Казань'],
      places: ['Казань'],
      remote: false,
      remoteRegions: [],
      regions: [],
    };
    expect(withinCareerGeography(item(cluster), geography)).toBe(true);
  });

  it('вне рынков — только когда вне все города', () => {
    const abroad = merged([record(7, 'Berlin, Germany'), MOSCOW]);
    expect(markGeography([item(abroad)], ['ru'])[0]!.explanation).not.toHaveProperty(
      'outsideGeography',
    );
  });

  it('числа мест: кластер считается один раз всего и по разу в каждом городе', () => {
    const facets = buildMatchedVacancyFacets([item(cluster)], []);
    expect((facets.places ?? []).reduce((sum, place) => sum + place.count, 0)).toBe(1);
    const tree = buildLocationTree(facets.places ?? []);
    expect(tree.countries.map((node) => node.count)).toEqual([1]);
    const cities = [...tree.nodes.values()].filter((node) => node.kind === 'city');
    expect(cities.map((node) => [node.label, node.count]).sort()).toEqual([
      ['Казань', 1],
      ['Москва', 1],
    ]);
  });
});
