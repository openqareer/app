import { afterEach, describe, expect, it } from 'vitest';
import { createTranslator, setTranslatorSource } from '../../../../shared/i18n/t';
import { currencyOptions } from '../vacancies/list/filterModel';
import { targetMoneyCurrency } from '../vacancies/card/moneyLines';
import { fallbackCurrency, showsCurrency } from './fallbackCurrency';

describe('B845: валюта, пока кандидат не выбирал', () => {
  afterEach(() => setTranslatorSource(null));

  const english = () => {
    const translator = createTranslator('en');
    setTranslatorSource(() => translator);
  };

  it('в русском интерфейсе — рубли, и они есть в переключателе', () => {
    expect(fallbackCurrency()).toBe('RUB');
    expect(showsCurrency('RUB', 'USD')).toBe(true);
  });

  it('вне русского — доллары, без рубля в переключателе', () => {
    english();
    expect(fallbackCurrency()).toBe('USD');
    expect(targetMoneyCurrency(null, undefined)).toBe('USD');
    expect(currencyOptions('USD').map((option) => option.code)).toEqual([
      'USD',
      'EUR',
      'AED',
      'ORIG',
    ]);
  });

  it('выбранный раньше рубль остаётся выбранным и видимым', () => {
    english();
    expect(targetMoneyCurrency('RUB', undefined)).toBe('RUB');
    expect(currencyOptions('RUB').map((option) => option.code)).toContain('RUB');
  });
});
