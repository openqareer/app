import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { clusterBatchByKeys } from './keyedClusterer';
import { SqliteVacancyPoolStore } from './sqliteVacancyPoolStore';
import { clusterVacancies } from './vacancyDeduplicator';
import { titleCore } from './vacancyTitleCore';

/**
 * B873, правило номеров: у одного работодателя разные номера с разными названиями — разные
 * вакансии; разные номера с одним названием (разные города) остаются одной карточкой.
 */

let serial = 0;

function job(
  sourceId: string,
  url: string,
  title: string,
  location?: string,
  company = 'Acme',
): UnifiedVacancy {
  serial += 1;
  const externalId = `n${serial}`;
  return {
    id: `${sourceId}:${externalId}`,
    fingerprint: `fp-${serial}`,
    title,
    company,
    description: '',
    requiredSkills: [],
    url,
    ...(location ? { location } : {}),
    provenance: {
      sourceType: 'json_api',
      sourceId,
      sourceUrl: url,
      externalId,
      observedAt: '2026-12-16T00:00:00.000Z',
    },
    publishedAt: '2026-12-16T00:00:00.000Z',
    status: 'active',
  };
}

const board = (number: number, title: string, location?: string) =>
  job('ats-acme', `https://acme.example/jobs/${number}`, title, location);

describe('B873: разные номера одного работодателя', () => {
  it.each([
    [
      'другое направление',
      'Senior Software Engineer, Payments',
      'Senior Software Engineer, Search',
    ],
    ['другой уровень', 'Software Engineer', 'Senior Software Engineer'],
    ['другая должность в одной сети', 'Superica Prep Cook', 'Superica Line Cook'],
  ])('%s — разные карточки', (_name, first, second) => {
    expect(clusterVacancies([board(1, first), board(2, second)])).toHaveLength(2);
  });

  it.each([
    ['пол и формат', 'Sales Associate (m/w/d) - Chicago', 'SALES ASSOCIATE, Full Time - Boston'],
    [
      'город с кодом штата',
      'Consultor de Vendas | Jardins/SP',
      'Consultor de Vendas | Blumenau/SC',
    ],
    ['приписка в скобках и знаки', 'Registered Nurse (Night Shift)', 'Registered Nurse!'],
    ['номер заявки', 'E3556 - Operator Emergency CDL', 'E7004 - Operator Emergency CDL'],
    ['сумма и бонус', 'Local Driver (Class A)', 'Local Driver (Class A) $1,500 Sign On bonus'],
    ['станция метро', 'Директор минимаркета (метро Купчино)', 'Директор минимаркета (м. Уручье)'],
  ])('%s не делает название другим', (_name, first, second) => {
    const locations = ['Chicago, IL', 'Boston, MA'] as const;
    expect(titleCore(first, locations[0])).toBe(titleCore(second, locations[1]));
  });

  it.each([
    [
      'город в хвосте названия',
      ['Sales Associate - Chicago', 'Chicago, IL'],
      ['Sales Associate - Boston', 'Boston, MA'],
    ],
    [
      'номер заявки',
      ['E3556 - Operator Emergency CDL Wage', 'Gretna, VA'],
      ['E7004 - Operator Emergency CDL Wage', 'Louisa, VA'],
    ],
    [
      'сумма и бонус за выход',
      ['Local Delivery Driver (Class A)', 'Iron Mountain, MI'],
      ['Local Delivery Driver (Class A) $1,500 Sign On bonus', 'Williston, VT'],
    ],
    [
      'станция метро в скобках',
      ['Заместитель директора минимаркета (метро Купчино)', 'Санкт-Петербург'],
      ['Заместитель директора минимаркета (метро Новаторская)', 'Москва'],
    ],
    [
      'только город вакансии при одинаковом названии',
      ['Store Manager - Boston', 'Boston, MA'],
      ['Store Manager - Boston', 'Cambridge, MA'],
    ],
  ] as const)('одно название, отличается %s — остаётся одной карточкой', (_name, first, second) => {
    expect(
      clusterVacancies([board(1, first[0], first[1]), board(2, second[0], second[1])]),
    ).toHaveLength(1);
  });

  it.each([
    [
      'адрес точки в скобках',
      ['Администратор магазина (Кромы, К.Маркса, 96)', 'Кромы'],
      ['Администратор магазина (Кромы, Сидельникова, 5)', 'Кромы'],
    ],
    [
      'точка с названием города в хвосте',
      ['Sales Associate - Wilmington N Front St.', 'Wilmington, NC'],
      ['Sales Associate - St Augustine St George', 'Saint Augustine, FL'],
    ],
    [
      'номер магазина',
      ['Beauty Advisor Sally Beauty 3075', 'Pensacola, FL'],
      ['Beauty Advisor Sally Beauty 00144', 'Albany, GA'],
    ],
    ['номер смены', ['HiLo Operator I - 1st Shift', 'Yaphank, NY'], ['HiLo Operator I', 'NY']],
  ] as const)('%s не делает название другим', (_name, first, second) => {
    expect(titleCore(first[0], first[1])).toBe(titleCore(second[0], second[1]));
  });

  it('запись другой площадки идёт к карточке со своим названием, а не к первой похожей', () => {
    const clusters = clusterVacancies([
      board(1, 'Admin Assistant'),
      board(2, 'Marketing & Admin Assistant (West)'),
      job(
        'src-himalayas',
        'https://himalayas.example/jobs/a',
        'Marketing & Admin Assistant (West)',
      ),
    ]);
    const own = clusters.find((cluster) => cluster.sources.length === 2);

    expect(own?.canonicalTitle).toBe('Marketing & Admin Assistant (West)');
  });

  it('два номера на одном сайте из разных источников с разными названиями не склеиваются', () => {
    const clusters = clusterVacancies([
      job('ats-acme', 'https://ats.example/acme/jobs/1', 'Data Engineer, Ads'),
      job('src-indeed', 'https://ats.example/acme/jobs/2', 'Data Engineer, Risk'),
    ]);
    expect(clusters).toHaveLength(2);
  });

  it('разные площадки с разным написанием названия склеиваются, как раньше', () => {
    const clusters = clusterVacancies([
      job('ats-acme', 'https://acme.example/jobs/1', 'Backend Developer, Platform'),
      job('src-linkedin', 'https://linkedin.example/view/9', 'Backend Developer'),
    ]);
    expect(clusters).toHaveLength(1);
  });

  it('догон по записанным представителям держит то же правило', () => {
    const store = new SqliteVacancyPoolStore({ databasePath: ':memory:' });
    clusterBatchByKeys(store, [board(1, 'Senior Software Engineer, Payments')]);
    const second = clusterBatchByKeys(store, [board(2, 'Senior Software Engineer, Search')]);

    expect(second.created).toBe(1);
    expect(store.countClusters()).toBe(2);
  });
});
