import { describe, expect, it } from 'vitest';
import { compareRows } from '../../site/tariffsPageContent';
import { messages } from '../../../../shared/i18n/catalogs/en';
import { COMMON_FEATURES, GRID_TEXT, SOURCE_ROWS } from './tariffGrid';

const CYRILLIC = /[а-яё]/iu;

/** Что кабинет берёт из сетки лендинга: общие строки и значения пяти лимитных. */
const shown = compareRows().flatMap((row) => {
  if (!('cells' in row)) return [];
  if (row.cells.every((cell) => cell === 'y')) return [row.label];
  return SOURCE_ROWS.includes(row.label) ? row.cells : [];
}).filter((text) => CYRILLIC.test(text));

describe('B845: сетка лендинга на языке кабинета', () => {
  it('у каждой показанной строки есть перевод', () => {
    expect(shown.length).toBeGreaterThan(10);
    expect(shown.filter((text) => !(text in GRID_TEXT))).toEqual([]);
    expect(shown.filter((text) => !(text in messages))).toEqual([]);
  });

  it('по-русски строки те же, что на лендинге', () => {
    expect(Object.entries(GRID_TEXT).filter(([source, text]) => source !== text)).toEqual([]);
    expect(COMMON_FEATURES).toContain('Конструктор резюме');
  });
});
