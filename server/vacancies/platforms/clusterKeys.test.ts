import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import type { FeedClient } from '../freehire/feedClient';
import { clusterBatchByKeys } from '../keyedClusterer';
import { SqliteVacancyPoolStore } from '../sqliteVacancyPoolStore';
import { cathoPlan } from './catho';
import { cbopPlan } from './cbop';
import { euresPlan } from './eures';
import { jobkoreaPlan } from './jobkorea';
import { saraminPlan } from './saramin';
import { jobBankPlan } from './jobbankCanada';
import { jobtechPlan } from './jobtech';
import type { BuildEnv, PlatformPlan } from './partitionReader';
import { jobschPlan, shinePlan, xingPlan } from './sitemapPlatforms';
import { trudvsemPlan } from './trudvsem';

/**
 * Ссылка — ключ склейки (`keyedClusterer` ищет по ней раньше номера): у каждой вакансии
 * площадки она своя, иначе разные вакансии сливаются в одну карточку.
 */
const UUIDS = [1, 2, 3].map((n) => `0000000${n}-aaaa-bbbb-cccc-000000000000`);
const TITLES = ['Welder', 'Nurse', 'Accountant'];
const COMPANY = 'Acme';

const offline = {
  pause: async () => {},
  getJson: async () => Promise.reject(new Error('offline')),
} as unknown as FeedClient;

/** Тело объявления там, где площадка отдаёт его отдельно: без него вакансия не берётся. */
const TEXT = `<p>${'Duty of the role. '.repeat(20)}</p>`;
const BODY = `<div class="user_content">${TEXT}</div><div id="detail-content">${TEXT}</div>`;

const posting = (title: string) =>
  `<script type="application/ld+json">${JSON.stringify({
    '@type': 'JobPosting',
    title,
    hiringOrganization: { name: COMPANY },
    description: `${title} description`,
    datePosted: new Date().toISOString(),
  })}</script>${BODY}`;

type Case = readonly [string, PlatformPlan<never, unknown>, (n: number) => unknown];

const sitemapItem = (url: (n: number) => string) => (n: number) => ({
  url: url(n),
  id: UUIDS[n]!,
});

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
  ['shine', shinePlan, sitemapItem((n) => `https://www.shine.com/jobs/a/acme/${n + 1}`)],
  ['xing', xingPlan, sitemapItem((n) => `https://www.xing.com/jobs/city-title-${n + 1}`)],
  [
    'jobsch',
    jobschPlan,
    sitemapItem((n) => `https://www.jobs.ch/en/vacancies/detail/${UUIDS[n]}/`),
  ],
  [
    'cbop',
    cbopPlan,
    (n: number) => ({
      id: `hash-${n}`,
      stanowisko: TITLES[n],
      pracodawca: COMPANY,
      zakresObowiazkow: `Duty ${n}`,
      dataDodaniaCbop: new Date().toISOString().slice(0, 10),
    }),
  ],
  [
    'saramin',
    saraminPlan,
    (n: number) => ({ id: String(n + 1), title: TITLES[n], company: COMPANY, posted: '' }),
  ],
  ['catho', cathoPlan, sitemapItem((n) => `https://www.catho.com.br/vagas/dev/${n + 1}/`)],
  [
    'jobkorea',
    jobkoreaPlan,
    sitemapItem((n) => `https://www.jobkorea.co.kr/Recruit/GI_Read/${n + 1}`),
  ],
] as unknown as readonly Case[];

describe('карточки площадок не склеиваются по ссылке', () => {
  it.each(CASES)('%s: две вакансии — две карточки, следующая — третья', async (id, plan, item) => {
    let current = 0;
    const env: BuildEnv = {
      client: { ...offline, getText: async () => posting(TITLES[current]!) } as FeedClient,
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
