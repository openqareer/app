import { describe, expect, it, vi } from 'vitest';
import { entryLanguage, languageList, type EntriesReader } from './catalogLanguageList';
import type { CatalogEntriesPage } from './vacancyCatalogProjection';

type Row = CatalogEntriesPage['items'][number];

const row = (key: string, over: Partial<Row> = {}): Row => ({
  clusterId: key,
  status: 'active',
  key,
  path: `/vacancies/job/${key}`,
  title: 'Software Engineer',
  company: `Company ${key}`,
  location: 'Berlin',
  isRemote: false,
  summary: 'We are looking for a developer to join the team and build the product with us.',
  skills: [],
  sourceUrl: 'https://example.test/v',
  publishedAt: `2026-12-${key.padStart(2, '0')}T08:00:00Z`,
  lastSeenAt: '2026-12-22T09:00:00Z',
  sourceCount: 1,
  ...over,
});

const rows = [
  row('1', { isRemote: true, salaryLabel: '300 000 — 400 000 ₽ в месяц' }),
  row('2', { company: 'Acme', salaryLabel: 'от 100 000 ₽ в месяц' }),
  row('3', { company: 'ACME' }),
];

const request = { code: 'en', places: ['berlin'], perPlace: 100 } as const;

function reader() {
  return vi.fn<EntriesReader>(() => ({ items: rows, total: rows.length }));
}

describe('B918: список вакансий языка', () => {
  it('фильтры отбирают из прочитанного списка и не читают базу заново', () => {
    const read = reader();
    const owner = {};
    const keys = (filter: object) => languageList(owner, read, { ...request, ...filter })?.keys;

    expect(keys({})).toEqual(['3', '2', '1']);
    expect(keys({ format: 'remote' })).toEqual(['1']);
    expect(keys({ salaryFrom: 200_000 })).toEqual(['1']);
    expect(keys({ company: ' acme ' })).toEqual(['3', '2']);
    for (let i = 0; i < 20; i += 1) expect(keys({ company: `nobody ${i}` })).toEqual([]);
    expect(read).toHaveBeenCalledTimes(1);
    expect(read.mock.calls[0]![0]).toEqual({ limit: 100, place: 'berlin', knownTotal: 0 });
  });

  it('считает вакансии с зарплатой и с вилкой по самому списку', () => {
    const owner = {};
    const read = reader();
    expect(languageList(owner, read, request)).toMatchObject({ withSalary: 2, withRange: 1 });
    expect(languageList(owner, read, { ...request, company: 'Acme' })).toMatchObject({
      withSalary: 1,
      withRange: 0,
    });
  });

  it('не берёт hh.ru, русские и чужой язык; неизвестный язык — в конце', () => {
    const mixed = [
      row('11', { sourceUrl: 'https://hh.ru/vacancy/1' }),
      row('12', { title: 'Разработчик', summary: 'Ищем разработчика в команду продукта.' }),
      row('13', {
        title: 'Développeur',
        summary: 'Nous recherchons un développeur pour rejoindre notre équipe et le produit.',
      }),
      row('14', { title: 'SRE', summary: '' }),
      row('15'),
    ];
    const read = vi.fn<EntriesReader>(() => ({ items: mixed, total: mixed.length }));
    expect(languageList({}, read, request)?.keys).toEqual(['15', '14']);
  });

  it('определяет язык заново, когда у вакансии появился текст', () => {
    const empty = row('21', { title: 'SRE', summary: '' });
    expect(entryLanguage(empty)).toBe('unknown');
    const summary = 'Nous recherchons un développeur pour rejoindre notre équipe et le produit.';
    expect(entryLanguage({ ...empty, summary })).toBe('fr');
  });

  it('помнит, что город просмотрен не весь', () => {
    const read = vi.fn<EntriesReader>(() => ({
      items: rows,
      total: rows.length,
      nextCursor: { publishedMs: 1, key: '1' },
    }));
    expect(languageList({}, read, request)?.complete).toBe(false);
  });
});
