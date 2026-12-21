import { describe, expect, it } from 'vitest';
import { parseFormatFilter, parseSalaryFilter, workFormatOf } from './workFormat';

const base = { isRemote: false, title: 'Бухгалтер', summary: '', location: 'Москва' };

describe('формат работы (B889)', () => {
  it('«Удалённо» только по флагу', () => {
    expect(workFormatOf({ ...base, isRemote: true })).toBe('remote');
    expect(workFormatOf({ ...base, title: 'Remote accountant' })).toBe('unknown');
  });

  it('«Гибрид» и «Офис» только когда это написано', () => {
    expect(workFormatOf({ ...base, title: 'Бухгалтер (гибрид)' })).toBe('hybrid');
    expect(workFormatOf({ ...base, summary: 'Hybrid work, 3 days in office' })).toBe('hybrid');
    expect(workFormatOf({ ...base, summary: 'Работа в офисе, полный день' })).toBe('office');
    expect(workFormatOf({ ...base, summary: 'This is an on-site role' })).toBe('office');
    expect(workFormatOf({ ...base, summary: 'Формат работы: офис' })).toBe('office');
  });

  it('«Офис» не выводится из отсутствия пометки и из названия должности', () => {
    expect(workFormatOf(base)).toBe('unknown');
    expect(workFormatOf({ ...base, title: 'Офис-менеджер' })).toBe('unknown');
    expect(workFormatOf({ ...base, title: 'Office Manager' })).toBe('unknown');
    expect(workFormatOf({ ...base, summary: 'Офисный пакет, Excel' })).toBe('unknown');
  });

  it('гибрид сильнее офиса, а флаг удалёнки сильнее текста', () => {
    expect(workFormatOf({ ...base, summary: 'гибрид, часть дней в офисе' })).toBe('hybrid');
    expect(workFormatOf({ ...base, isRemote: true, title: 'Hybrid' })).toBe('remote');
  });

  it('читает только известные значения адреса', () => {
    expect(parseFormatFilter('hybrid')).toBe('hybrid');
    expect(parseFormatFilter('any')).toBeUndefined();
    expect(parseFormatFilter('unknown')).toBeUndefined();
    expect(parseSalaryFilter('150000')).toBe(150_000);
    expect(parseSalaryFilter('0')).toBeUndefined();
    expect(parseSalaryFilter('-5')).toBeUndefined();
    expect(parseSalaryFilter('1e6')).toBeUndefined();
    expect(parseSalaryFilter('99999999')).toBeUndefined();
    expect(parseSalaryFilter(['1'])).toBeUndefined();
  });
});
