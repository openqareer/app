import { describe, expect, it } from 'vitest';
import { catalogPlaceOf } from './vacancyCatalogFacets';
import type { CatalogEntry } from './vacancyCatalogPage';

const at = (location: string | undefined, isRemote = false) =>
  catalogPlaceOf({ location, isRemote } as CatalogEntry);

describe('место каталога по полной строке (города-тёзки)', () => {
  it.each([
    'Москва',
    'Moscow',
    'Москва, Россия',
    'Moscow, Russia',
    'Moscow, RU',
    'Moscow, Russian Federation',
    'Москва, Москва',
    'Moscow, Moscow Oblast, Russia',
    'Москва, м. Сокол',
    'Москва, Россия, Moscow, ID',
  ])('«%s» остаётся в разделе Москвы', (location) => {
    expect(at(location)?.slug).toBe('moscow');
  });

  it.each([
    ['Moscow, ID, United States', 'moscow-id', 'Moscow, ID'],
    ['Moscow, Idaho', 'moscow-id', 'Moscow, ID'],
    ['Moscow, ID', 'moscow-id', 'Moscow, ID'],
    ['Moscow, Idaho, USA', 'moscow-id', 'Moscow, ID'],
  ])('«%s» уходит в свой раздел', (location, slug, label) => {
    expect(at(location)).toEqual({ slug, label });
  });

  it('Paris, TX не попадает в раздел Парижа, а Paris, France остаётся', () => {
    expect(at('Paris, TX, United States')?.slug).toBe('paris-tx');
    expect(at('Paris, France')?.slug).toBe('paris');
    expect(at('Paris, Île-de-France, France')?.slug).toBe('paris');
  });

  it('двухбуквенный код страны не принимается за штат', () => {
    expect(at('Berlin, DE')?.slug).toBe('berlin');
    expect(at('Berlin, Germany')?.slug).toBe('berlin');
    expect(at('San Francisco, CA, United States')?.slug).toBe('san-francisco');
  });

  it('город, о стране которого справочник не знает, не трогается', () => {
    expect(at('Springfield, IL, United States')?.slug).toBe('springfield');
  });

  it('чужая страна без штата не идёт в раздел города-тёзки', () => {
    expect(at('Moscow, Belarus')).toBeNull();
    expect(at('Moscow, Belarus', true)?.slug).toBe('remote');
  });
});
