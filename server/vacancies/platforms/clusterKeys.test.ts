import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import type { FeedClient } from '../freehire/feedClient';
import { clusterBatchByKeys } from '../keyedClusterer';
import { SqliteVacancyPoolStore } from '../sqliteVacancyPoolStore';
import { euresPlan } from './eures';
import { jobBankPlan } from './jobbankCanada';
import { jobtechPlan } from './jobtech';
import type { BuildEnv, PlatformPlan } from './partitionReader';
import { trudvsemPlan } from './trudvsem';

/**
 * Ссылка — ключ склейки (`keyedClusterer` ищет по ней раньше номера): у каждой вакансии
 * площадки она своя, иначе разные вакансии сливаются в одну карточку.
 */
const TITLES = ['Welder', 'Nurse', 'Accountant'];
const COMPANY = 'Acme';

const offline = {
  pause: async () => {},
  getJson: async () => Promise.reject(new Error('offline')),
} as unknown as FeedClient;

type Case = readonly [string, PlatformPlan<never, unknown>, (n: number) => unknown];

const CASES = [
  [
    'jobtech',
    jobtechPlan,
    (n: number) => ({
      id: String(n + 1),
      headline: TITLES[n],
      employer: { name: COMPANY },
      webpage_url: `https://arbetsformedlingen.se/platsbanken/annonser/${n + 1}`,
      publication_date: new Date().toISOString(),
    }),
  ],
  [
    'eures',
    euresPlan,
    (n: number) => ({
      id: `jv-${n}`,
      title: TITLES[n],
      employer: { name: COMPANY },
      creationDate: Date.now(),
    }),
  ],
  [
    'jobbankca',
    jobBankPlan,
    (n: number) => ({ id: String(n + 1), title: TITLES[n], company: COMPANY, location: 'BC' }),
  ],
  [
    'trudvsem',
    trudvsemPlan,
    (n: number) => ({
      full: '',
      vacancy: {
        id: `src-trudvsem:${n}`,
        fingerprint: `src-trudvsem:${n}`,
        title: TITLES[n]!,
        company: COMPANY,
        description: '',
        requiredSkills: [],
        url: `https://trudvsem.ru/vacancy/card/1/${n}`,
        provenance: {
          sourceType: 'json_api',
          sourceId: 'src-trudvsem',
          sourceUrl: `https://trudvsem.ru/vacancy/card/1/${n}`,
          externalId: String(n),
          observedAt: new Date().toISOString(),
        },
        publishedAt: new Date().toISOString(),
        status: 'active',
      } satisfies UnifiedVacancy,
    }),
  ],
] as unknown as readonly Case[];

describe('карточки площадок не склеиваются по ссылке', () => {
  it.each(CASES)('%s: две вакансии — две карточки, следующая — третья', async (id, plan, item) => {
    let current = 0;
    const env: BuildEnv = {
      client: offline,
      context: { observedAt: new Date().toISOString(), sourceName: id },
      sourceId: `src-fh-${id}`,
      known: () => undefined,
      takeDetail: () => true,
      detailFailed: () => {},
    };
    const vacancies: UnifiedVacancy[] = [];
    for (current = 0; current < 3; current += 1) {
      const vacancy = await plan.build(item(current), env);
      expect(vacancy).toMatchObject({ title: TITLES[current] });
      vacancies.push(vacancy as UnifiedVacancy);
    }
    expect(new Set(vacancies.map((v) => v.url)).size).toBe(3);

    const store = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    clusterBatchByKeys(store, vacancies.slice(0, 2));
    expect(store.countClusters()).toBe(2);
    clusterBatchByKeys(store, vacancies.slice(2));
    expect(store.countClusters()).toBe(3);
  });
});
