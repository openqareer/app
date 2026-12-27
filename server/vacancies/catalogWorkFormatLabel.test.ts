import { describe, expect, it } from 'vitest';
import { parseFormatFilter } from '../../shared/workFormat';
import { shownWorkFormat } from './catalogLabels';

/** B954: `ON_SITE` — место работодателя, не только офис; меняется подпись, а не значение. */
describe('подпись формата «на месте»', () => {
  it('в каталоге вместо «Офис»', () => {
    expect(shownWorkFormat('office')).toBe('На месте');
  });

  it('прежние ссылки `?format=office` продолжают работать', () => {
    expect(parseFormatFilter('office')).toBe('office');
  });
});
