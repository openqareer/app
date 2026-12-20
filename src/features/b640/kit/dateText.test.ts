import { afterEach, describe, expect, it } from 'vitest';
import { createTranslator, setTranslatorSource } from '../../../../shared/i18n/t';
import { formatDateTyping, isoToDateText, readDateText } from './dateText';

describe('dateText: «дд.мм.гггг» на экране, ISO в API (B733)', () => {
  it('ISO показывается как дд.мм.гггг, пустое и битое — пустой строкой', () => {
    expect(isoToDateText('2026-12-01')).toBe('01.12.2026');
    expect(isoToDateText('')).toBe('');
    expect(isoToDateText('01.12.2026')).toBe('');
  });

  it('полная дата читается в ISO', () => {
    expect(readDateText('01.12.2026')).toEqual({ iso: '2026-12-01' });
    expect(readDateText('1.2.2027')).toEqual({ iso: '2027-02-01' });
    expect(readDateText(' 29.02.2028 ')).toEqual({ iso: '2028-02-29' });
  });

  it('пусто — пустое значение без ошибки', () => {
    expect(readDateText('')).toEqual({ iso: '' });
    expect(readDateText('   ')).toEqual({ iso: '' });
  });

  it('несуществующая или неполная дата — ошибка формата', () => {
    for (const bad of [
      '31.02.2026',
      '29.02.2027',
      '12.2026',
      '01/12/2026',
      '2026-12-01',
      '00.01.2026',
      '1.13.2026',
    ]) {
      expect(readDateText(bad), bad).toEqual({ iso: '', error: 'Дата в виде дд.мм.гггг' });
    }
  });

  it('дата позже допустимой — своя ошибка', () => {
    expect(readDateText('23.11.2026', '2026-11-22')).toEqual({
      iso: '',
      error: 'Не позже 22.11.2026',
    });
    expect(readDateText('22.11.2026', '2026-11-22')).toEqual({ iso: '2026-11-22' });
  });

  it('при наборе цифр точки ставятся сами', () => {
    expect(formatDateTyping('0')).toBe('0');
    expect(formatDateTyping('011')).toBe('01.1');
    expect(formatDateTyping('01122026')).toBe('01.12.2026');
    expect(formatDateTyping('01.12.2026')).toBe('01.12.2026');
    expect(formatDateTyping('011220269')).toBe('01.12.2026');
  });

  it('ручные точки и короткий день не ломаются', () => {
    expect(formatDateTyping('1.2.2027')).toBe('1.2.2027');
    expect(formatDateTyping('1.')).toBe('1.');
    expect(formatDateTyping('01.122')).toBe('01.12.2');
    expect(formatDateTyping('01.12.20261')).toBe('01.12.2026');
    expect(formatDateTyping('')).toBe('');
  });
});

describe('dateText на английском: «мм/дд/гггг» (B845)', () => {
  afterEach(() => setTranslatorSource(null));

  it('показывает, набирает и читает дату в порядке языка', () => {
    const english = createTranslator('en');
    setTranslatorSource(() => english);
    expect(isoToDateText('2026-12-01')).toBe('12/01/2026');
    expect(formatDateTyping('12012026')).toBe('12/01/2026');
    expect(readDateText('12/01/2026')).toEqual({ iso: '2026-12-01' });
    expect(readDateText('12/31/2026')).toEqual({ iso: '2026-12-31' });
    expect(readDateText('31/12/2026').iso).toBe('');
  });
});
