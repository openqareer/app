import { describe, expect, it } from 'vitest';
import { placeDisplayName } from './catalogPlaceName';

describe('placeDisplayName', () => {
  it('gives the dictionary name whatever case the source published', () => {
    expect(placeDisplayName('new-york', 'new york city')).toBe('Нью-Йорк');
    expect(placeDisplayName('london', 'london')).toBe('Лондон');
    expect(placeDisplayName('san-francisco', 'SAN FRANCISCO')).toBe('Сан-Франциско');
  });

  it('keeps a Russian or a remote label', () => {
    expect(placeDisplayName('moscow', 'Москва')).toBe('Москва');
    expect(placeDisplayName('remote', 'Удалённо')).toBe('Удалённо');
  });

  it('capitalizes a city the dictionary does not know', () => {
    expect(placeDisplayName('keyport', 'keyport')).toBe('Keyport');
    expect(placeDisplayName('keyport', 'KEYPORT')).toBe('Keyport');
    expect(placeDisplayName('rio-de-janeiro', 'rio de janeiro')).toBe('Rio de Janeiro');
  });

  it('keeps published mixed case and abbreviations', () => {
    expect(placeDisplayName('mclean', 'McLean')).toBe('McLean');
    expect(placeDisplayName('san-juan', 'san Juan')).toBe('San Juan');
    expect(placeDisplayName('nyc', 'NYC')).toBe('NYC');
  });

  it('keeps a homonym apart from the famous city', () => {
    expect(placeDisplayName('paris-tx', 'paris, TX')).toBe('Paris, TX');
    expect(placeDisplayName('moscow-id', 'Moscow, ID')).toBe('Moscow, ID');
  });
});
