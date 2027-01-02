import { describe, expect, it } from 'vitest';
import { homeFirst, homePlaceOf } from './homePlaceOrder';

interface RowExtra {
  readonly isRemote?: boolean;
  readonly remoteScope?: string;
  readonly deadLink?: boolean;
}

const row = (id: string, canonicalLocation: string, extra: RowExtra = {}) => ({
  cluster: {
    id,
    canonicalTitle: 'CTO',
    primaryUrl: `https://example.test/${id}`,
    status: 'active' as const,
    canonicalLocation,
    ...extra,
  },
  explanation: {},
});
const ids = (rows: readonly { readonly cluster: { readonly id: string } }[]) =>
  rows.map(({ cluster }) => cluster.id);

const MOSCOW = { country: 'Россия', region: 'ru' } as const;

describe('homePlaceOf', () => {
  it('страна и рынок из города или страны профиля', () => {
    expect(homePlaceOf('Москва')).toEqual(MOSCOW);
    expect(homePlaceOf('Россия')).toEqual(MOSCOW);
    expect(homePlaceOf('Berlin, Germany')).toEqual({ country: 'Германия', region: 'eu' });
  });

  it('места нет, оно не распознано или кандидат сам сказал, где ищет, — дома нет', () => {
    expect(homePlaceOf(undefined)).toBeUndefined();
    expect(homePlaceOf('  ')).toBeUndefined();
    expect(homePlaceOf('Ывапролд')).toBeUndefined();
    expect(homePlaceOf('Москва', { searchLocations: ['Берлин'] })).toBeUndefined();
    expect(homePlaceOf('Москва', { workFormats: ['relocation'] })).toBeUndefined();
    expect(homePlaceOf('Москва', { relocationHelpOnly: true })).toBeUndefined();
    expect(homePlaceOf('Москва', { searchLocations: [], workFormats: ['office'] })).toEqual(MOSCOW);
  });
});

describe('homeFirst', () => {
  const rows = [
    row('denver', 'Denver, CO'),
    row('remote-us', 'Remote', { isRemote: true, remoteScope: 'US' }),
    row('spb', 'Санкт-Петербург'),
    row('remote-any', 'Remote', { isRemote: true, remoteScope: 'global' }),
    row('berlin', 'Berlin, Germany'),
    row('remote-silent', 'Remote', { isRemote: true }),
    row('dead-moscow', 'Москва', { deadLink: true }),
    row('kazan', 'Kazan, Russia'),
  ];

  it('своя страна и доступная удалёнка выше, порядок внутри частей прежний, ничего не пропало', () => {
    const ordered = homeFirst(rows, MOSCOW);
    expect(ids(ordered)).toEqual([
      'spb', 'remote-any', 'remote-silent', 'kazan', 'denver', 'remote-us', 'berlin', 'dead-moscow',
    ]);
    expect(homeFirst(ordered, MOSCOW)).toEqual(ordered);
    expect(ids(rows)[0]).toBe('denver');
  });

  it('вакансия в нескольких городах — своя, если хотя бы один в стране кандидата', () => {
    const several = { ...row('several', 'Berlin, Germany') };
    const withPlaces = {
      ...several,
      cluster: { ...several.cluster, places: [{ location: 'Berlin, Germany' }, { location: 'Москва' }] },
    };
    expect(ids(homeFirst([row('denver', 'Denver, CO'), withPlaces as never], MOSCOW))).toEqual([
      'several', 'denver',
    ]);
  });

  it('рынок страны неизвестен: удалёнка с названной страной не считается доступной', () => {
    const home = { country: 'Нигерия' };
    expect(ids(homeFirst(rows.slice(0, 4), home))).toEqual(['remote-any', 'denver', 'remote-us', 'spb']);
  });
});
