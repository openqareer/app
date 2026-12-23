// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { createTranslator, setTranslatorSource } from '../../../../shared/i18n/t';
import { mount, type Mounted } from '../kit/testDom';
import { CurrencySwitch } from './CurrencySwitch';

const RATES = { date: '2026-11-10', rubPerUnit: { USD: 90, EUR: 99 } };

let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  setTranslatorSource(null);
});

const show = (value: 'USD' | 'RUB') => {
  view = mount(<CurrencySwitch value={value} rates={RATES} onChange={() => undefined} />);
  return view.container.innerHTML;
};

describe('B845: подсказка о курсе в «Офферах»', () => {
  it('вне русского интерфейса называет курс к показываемой валюте, без рублей', () => {
    const translator = createTranslator('en');
    setTranslatorSource(() => translator);
    const html = show('USD');
    expect(html).toContain('€1 = $1.1');
    expect(html).not.toContain('₽');
  });

  it('по-русски остаётся в рублях', () => {
    expect(show('RUB')).toContain('1 € = 99 ₽');
  });
});
