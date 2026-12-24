import { describe, expect, it } from 'vitest';
import { normalizeAtsBoard } from './atsBoardAdapters';
import { EMPLOYER_BOARDS, employerPageUrl } from './employerPages';
import { clusterBatchByKeys, detachVacanciesByKeys } from './keyedClusterer';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { normalizeUrl } from './vacancyLinkKey';

const CONTEXT = { observedAt: '2026-12-24T00:00:00.000Z' };

/** B891: площадка выключена — кандидат идёт на страницу вакансии у работодателя. */
describe('адрес вакансии на сайте работодателя', () => {
  it('берёт сверенную страницу вакансии', () => {
    expect(employerPageUrl('personio', 'aobis', '2578854')).toBe(
      'https://www.aobis.de/job/service-desk-engineer-m-w-div/',
    );
    expect(employerPageUrl('ashby', 'Lemonade', 'e0559560-e074-4993-9f2d-65d706708f28')).toBe(
      'https://makers.lemonade.com/role/senior-car-insurance-pricing-expert-tel-aviv-israel-e0559560',
    );
  });

  it('новую вакансию сверенной доски ведёт на список вакансий, ссылка у каждой своя', () => {
    expect(employerPageUrl('personio', 'aobis', '1')).toBe(
      'https://www.aobis.de/karriere/aobis-jobs/#1',
    );
    expect(employerPageUrl('ashby', 'Lemonade', 'abc')).toBe('https://makers.lemonade.com/#abc');
    expect(employerPageUrl('personio', 'genuine', '1')).toBe(
      'https://join.com/companies/genuine-commercecom#1',
    );
  });

  it('двух номеров с одной сверенной страницей нет', () => {
    for (const [board, { postings }] of Object.entries(EMPLOYER_BOARDS)) {
      const links = Object.values(postings ?? {}).map(normalizeUrl);
      expect(new Set(links).size, board).toBe(links.length);
    }
  });

  it('у доски, где сайт показывает не всю ленту, остальные не подменяет', () => {
    const board = 'borchers-und-kollegen-managementberatung';

    expect(employerPageUrl('personio', board, '2077137')).toBe(
      'https://www.borchers-kollegen.de/karriere/praktikanten/',
    );
    expect(employerPageUrl('personio', board, '2048474')).toBeUndefined();
  });

  it('без полного списка на сайте новые номера не подменяет', () => {
    for (const board of ['nbrx', 'opus', 'seg-wiesbaden']) {
      expect(employerPageUrl('personio', board, '1')).toBeUndefined();
    }
    expect(employerPageUrl('personio', 'opus', '1483994')).toBe(
      'https://www.opus-marketing.de/career/1483994/',
    );
  });

  it('чужие доски и пустой номер не трогает', () => {
    expect(employerPageUrl('personio', 'personio', '1834171')).toBeUndefined();
    expect(employerPageUrl('personio', 'aobis', '')).toBeUndefined();
    expect(employerPageUrl('personio', 'constructor', '1')).toBeUndefined();
    expect(employerPageUrl('ashby', 'genki', 'constructor')).toBe(
      'https://genki.com/jobs?ashby_jid=constructor',
    );
  });

  it('подставляет адрес при разборе лент Personio и Ashby', () => {
    const [personio] = normalizeAtsBoard(
      'ats-personio-aobis',
      '<workzag-jobs><position><id>707266</id><name>Fachinformatiker</name></position></workzag-jobs>',
      CONTEXT,
    );
    const [ashby] = normalizeAtsBoard(
      'ats-ashby-genki',
      {
        jobs: [{ id: 'abc', title: 'SWE', jobUrl: 'https://jobs.ashbyhq.com/genki/abc' }],
      },
      CONTEXT,
    );

    expect(personio?.url).toBe(
      'https://www.aobis.de/job/fachinformatikerin-fuer-systemintegration-m-w-div/',
    );
    expect(ashby?.url).toBe('https://genki.com/jobs?ashby_jid=abc');
  });
});

/** B891: одна ссылка на всех склеивала доску в одну карточку. */
describe('карточки вакансий со ссылкой на список работодателя', () => {
  const jobs = (...ids: string[]) =>
    normalizeAtsBoard(
      'ats-ashby-lemonade',
      { jobs: ids.map((id) => ({ id, title: `Role ${id}`, descriptionPlain: `Text ${id}` })) },
      CONTEXT,
    );
  const sizes = (store: SqliteVacancyPoolStore) =>
    store.loadClusters().map((cluster) => cluster.vacanciesCount);

  it('у каждой вакансии своя карточка, и новая не вливается в чужую', () => {
    const store = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    clusterBatchByKeys(store, jobs('aaa', 'bbb'));
    expect(sizes(store)).toEqual([1, 1]);

    clusterBatchByKeys(store, jobs('ccc'));
    expect(sizes(store)).toEqual([1, 1, 1]);
    store.close();
  });

  it('вернувшаяся после снятия открывает свою карточку', () => {
    const store = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    const [first, second] = jobs('aaa', 'bbb');
    clusterBatchByKeys(store, [first!, second!]);
    detachVacanciesByKeys(store, [first!]);
    expect(sizes(store)).toEqual([1]);

    clusterBatchByKeys(store, [first!]);
    expect(sizes(store)).toEqual([1, 1]);
    store.close();
  });
});
