import { afterEach, describe, expect, it } from 'vitest';
import { createTranslator, setTranslatorSource } from '../../../../shared/i18n/t';
import { ratesTipText } from './list/ratesNote';
import { ratePairs } from './ratePairs';

const RATES = { date: '2026-11-10', rubPerUnit: { USD: 80, EUR: 90, AED: 22 } };

describe('ratePairs', () => {
  afterEach(() => setTranslatorSource(null));

  const english = () => {
    const translator = createTranslator('en', {});
    setTranslatorSource(() => translator);
  };

  it('по-русски — курс к рублю, как раньше', () => {
    expect(ratePairs(RATES, ['USD', 'EUR'], 'RUB')).toEqual(['1 $ = 80 ₽', '1 € = 90 ₽']);
  });

  it('B845: вне русского интерфейса — курс к показываемой валюте, без рублей', () => {
    english();
    const pairs = ratePairs(RATES, ['USD', 'EUR'], 'USD');
    expect(pairs).toEqual(['€1 = $1.13']);
    expect(pairs.join(' ')).not.toContain('₽');
  });

  it('B845: дирхамы и «как в вакансии»', () => {
    english();
    const pairs = ratePairs(RATES, ['USD', 'EUR', 'AED'], 'AED').map((pair) =>
      pair.replace(/\u00a0/gu, ' '),
    );
    expect(pairs).toEqual(['$1 = AED 3.64', '€1 = AED 4.09']);
  });
});

describe('ratesTipText', () => {
  afterEach(() => setTranslatorSource(null));

  it('B845: подсказка у «Денег» в английском кабинете не называет рубли', () => {
    const translator = createTranslator('en', {});
    setTranslatorSource(() => translator);
    const text = ratesTipText(RATES, 'USD')!;
    expect(text).toContain('€1 = $1.13');
    expect(text).not.toContain('₽');
  });

  it('по-русски подсказка прежняя: курс к рублю', () => {
    expect(ratesTipText(RATES)).toContain('1 $ = 80 ₽, 1 € = 90 ₽');
  });
});
