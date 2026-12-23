import { describe, expect, it } from 'vitest';
import { russianRoleLabel } from './catalogRoleNamesRu';
import { buildSearchIndex } from './vacancyCatalogSearch';

const listing = (
  place: string,
  placeLabel: string,
  count: number,
  role?: string,
  roleLabel?: string,
) => ({
  place,
  placeLabel,
  path: `/vacancies/${place}${role ? `/${role}` : ''}`,
  count,
  ...(role ? { role, roleLabel } : {}),
});

describe('catalog search index', () => {
  it('lists real cities alphabetically and roles by total count', () => {
    const index = buildSearchIndex([
      listing('moscow', 'Москва', 10),
      listing('almaty', 'Алматы', 4),
      listing('moscow', 'Москва', 6, 'accountant', 'Accountant'),
      listing('almaty', 'Алматы', 3, 'accountant', 'Accountant'),
      listing('moscow', 'Москва', 5, 'lawyer', 'Юрист'),
    ]);
    expect(index.cities.map((city) => city[1])).toEqual(['Алматы', 'Москва']);
    expect(index.roles).toEqual([
      ['accountant', 'Бухгалтер', 9, 'moscow'],
      ['lawyer', 'Юрист', 5, 'moscow'],
    ]);
  });

  it('keeps an unknown English role as published', () => {
    expect(russianRoleLabel('rust-developer', 'Rust Developer')).toBe('Rust Developer');
    expect(russianRoleLabel('x', 'Юрист')).toBe('Юрист');
  });
});

describe('B918: подсказки должностей другого языка', () => {
  const index = buildSearchIndex(
    [
      listing('remote', 'Remote', 900),
      listing('paris', 'Paris', 90),
      ...Array.from({ length: 1500 }, (_, index) =>
        listing('remote', 'Remote', 50, `remote-${index}`, `Remote role ${index}`),
      ),
      listing('paris', 'Paris', 3, 'comptable', 'Comptable'),
      listing('remote', 'Remote', 40, 'data-analyst', 'data analyst'),
      listing('paris', 'Paris', 4, 'data-analyst', 'Data analyste'),
    ],
    'fr',
  );

  it('профессии городов языка не вытесняются должностями «удалённо»', () => {
    expect(index.roles).toHaveLength(1500);
    expect(index.roles).toContainEqual(['comptable', 'Comptable', 3, 'paris']);
  });

  it('берёт местное название и город языка', () => {
    expect(index.roles).toContainEqual(['data-analyst', 'Data analyste', 44, 'paris']);
  });
});
