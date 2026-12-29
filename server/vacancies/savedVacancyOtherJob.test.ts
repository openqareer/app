import type { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { MultiSourceVacancyEngine } from './multiSourceVacancyEngine';
import {
  closedSavedApplicationIds,
  savedVacancySource,
  savedVacancyStates,
} from './savedVacancyStates';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { createClusterFromVacancy, mergeVacancyIntoCluster } from './vacancyDeduplicator';

/** B992: записи сохранённой вакансии в базе нет, а её карточка держит и другие работы. */
const OWN_URL = 'https://jobs.example.com/job/4460999';
const UNKNOWN = { closed: false, inCatalog: false };

function vacancy(
  id: string,
  title: string,
  url: string,
  extra: Partial<UnifiedVacancy> = {},
): UnifiedVacancy {
  const [sourceId = '', externalId = ''] = id.split(':');
  const now = new Date().toISOString();
  return {
    id,
    fingerprint: `fp-${id}`,
    title,
    company: 'Example',
    description: `${title}: build things`,
    requiredSkills: [],
    url,
    provenance: { sourceType: 'json_api', sourceId, sourceUrl: url, externalId, observedAt: now },
    publishedAt: now,
    status: 'active',
    ...extra,
  };
}

const own = vacancy('src-b:4460999', 'Head of Sales', OWN_URL, { location: 'Berlin' });
const other = vacancy('src-a:kept', 'Go Engineer', 'https://jobs.example.com/job/4460281', {
  location: 'Madrid',
  salary: { from: 90_000, currency: 'EUR' },
});

let pool: SqliteVacancyPoolStore | undefined;
afterEach(() => pool?.close());

/** Карточка из `members`; первая даёт ей имя. Записи `missing` площадка больше не показывает. */
function cardOf(members: readonly UnifiedVacancy[], missing: readonly UnifiedVacancy[]) {
  const store = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
  pool = store;
  for (const item of members) store.mergeSourceSlice(item.provenance.sourceId, [item]);
  const cluster = createClusterFromVacancy(members[0]!);
  for (const item of members.slice(1)) mergeVacancyIntoCluster(cluster, item);
  store.saveClusters([cluster]);
  const db = (store as unknown as { database: DatabaseSync }).database;
  for (const { id } of missing) {
    for (const table of ['vacancy_pool', 'vacancy_pool_index']) {
      db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
    }
  }
  const engine = new MultiSourceVacancyEngine({
    sources: [],
    pool: store,
    fetcher: async () => [],
  });
  return savedVacancySource(engine);
}

const context = { candidateLevel: undefined, regions: [], getTitleParse: () => undefined };
const refOf = (item: UnifiedVacancy) => ({ clusterId: `cluster-${item.id}`, url: item.url });
const stateOf = (source: ReturnType<typeof cardOf>, item: UnifiedVacancy) =>
  savedVacancyStates(source, [refOf(item)], context)[`cluster-${item.id}`];
const application = (item: UnifiedVacancy) => [
  { id: 'app', stage: 'saved', ...refOf(item), vacancy: { url: item.url } },
];

describe('сохранённая без записи в базе (B992)', () => {
  it('под чужой карточкой: ни зарплаты, ни места, ни «открыта» другой работы', () => {
    const source = cardOf([other, own], [own]);
    expect(stateOf(source, own)).toEqual(UNKNOWN);
    expect(closedSavedApplicationIds(source, application(own)).size).toBe(0);
    expect(stateOf(source, other)).toMatchObject({ inCatalog: true, location: 'Madrid' });
  });

  it('карточка носит её номер, а открыта в ней другая работа: данные другой не показаны', () => {
    const source = cardOf([own, other], [own]);
    expect(stateOf(source, own)).toEqual(UNKNOWN);
    expect(closedSavedApplicationIds(source, application(own)).size).toBe(0);
  });

  it('то же объявление по тому же адресу есть в карточке: показано оно', () => {
    const twin = vacancy('src-c:77', 'Head of Sales', OWN_URL, { location: 'Berlin' });
    const source = cardOf([other, own, twin], [own]);
    expect(stateOf(source, own)).toMatchObject({ inCatalog: true, closed: false });
    expect(stateOf(source, own)).toMatchObject({ location: 'Berlin' });
    expect(stateOf(source, own)).not.toHaveProperty('salary');
  });

  it('тот же номер на другом сайте узла Oracle: показано то же объявление', () => {
    const oracle = (site: string) =>
      `https://eijc.fa.em2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/${site}/job/406`;
    const gone = vacancy('src-x:406', 'Head of Sales', oracle('CX_1'), { location: 'Berlin' });
    const twin = vacancy('src-y:406', 'Head of Sales', oracle('jobs'), { location: 'Berlin' });
    const source = cardOf([other, gone, twin], [gone]);
    expect(stateOf(source, gone)).toMatchObject({ inCatalog: true, location: 'Berlin' });
  });

  it('тот же голый номер на другой площадке ничего не доказывает', () => {
    const alien = vacancy('src-c:4460999', 'Driver', 'https://other.example/job/4460999', {
      location: 'Rome',
    });
    expect(stateOf(cardOf([alien, own], [own]), own)).toEqual(UNKNOWN);
  });

  it('в карточке только её объявление: данные свои и остаются', () => {
    expect(stateOf(cardOf([own], [own]), own)).toMatchObject({
      inCatalog: true,
      location: 'Berlin',
    });
  });

  describe('общая страница вакансий: адрес один, работы разные', () => {
    it.each([
      ['без номера', 'https://example.com/careers'],
      ['с цифрой в названии компании', 'https://jobs.example.com/acme1/careers'],
    ])('%s: чужие данные не показаны', (_name, page) => {
      const mine = vacancy('src-a:1001', 'Head of Sales', page, { location: 'Berlin' });
      const alien = vacancy('src-a:1002', 'Go Engineer', page, {
        location: 'Madrid',
        salary: { from: 90_000, currency: 'EUR' },
      });
      for (const members of [
        [alien, mine],
        [mine, alien],
      ]) {
        const source = cardOf(members, [mine]);
        expect(stateOf(source, mine)).toEqual(UNKNOWN);
        expect(closedSavedApplicationIds(source, application(mine)).size).toBe(0);
        expect(stateOf(source, alien)).toMatchObject({ inCatalog: true, location: 'Madrid' });
        pool?.close();
      }
    });

    it('работа другой площадки на той же странице: чужие данные не показаны', () => {
      const page = 'https://example.com/careers';
      const mine = vacancy('src-a:1001', 'Head of Sales', page);
      const alien = vacancy('src-b:77', 'Go Engineer', page, { location: 'Madrid' });
      expect(stateOf(cardOf([alien, mine], [mine]), mine)).toEqual(UNKNOWN);
    });

    it.each(['https://example.com/careers', 'https://jobs.example.com/acme1/careers'])(
      'сохранённой нет ни в базе, ни в карточках: другая работа с %s не показана',
      (page) => {
        const mine = vacancy('src-a:1001', 'Head of Sales', page);
        const alien = vacancy('src-a:1002', 'Go Engineer', page, { location: 'Madrid' });
        expect(stateOf(cardOf([alien], []), mine)).toEqual(UNKNOWN);
      },
    );

    it('в карточке одна она сама: данные свои и остаются', () => {
      const mine = vacancy('src-a:1001', 'Head of Sales', 'https://example.com/careers', {
        location: 'Berlin',
      });
      expect(stateOf(cardOf([mine], [mine]), mine)).toMatchObject({ location: 'Berlin' });
    });
  });
});
