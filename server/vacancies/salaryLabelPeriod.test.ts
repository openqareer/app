import { describe, expect, it } from 'vitest';
import { normalizeSalaryLabel } from './catalogCopy';
import { chipMatches } from './catalogChips';
import { parseSalaryLabel } from './catalogSalaryStats';
import { salaryLabelOf } from './salaryLabel';
import { countryPoolPay } from '../salaryMarket/countryPoolPay';

const nb = (n: number) => n.toLocaleString('ru-RU');

describe('B866: подпись зарплаты с периодом', () => {
  it('страницы владельца: «15 $ в час» и «… $ в год»', () => {
    expect(salaryLabelOf({ from: 15, to: 15, currency: 'USD', period: 'hour' })).toBe('15 $ в час');
    expect(salaryLabelOf({ from: 15, currency: 'USD', period: 'hour' })).toBe('от 15 $ в час');
    expect(salaryLabelOf({ from: 15, to: 15, currency: 'USD' })).toBe('15 $ в час');
    expect(salaryLabelOf({ from: 157_500, to: 283_500, currency: 'USD' })).toBe(
      `${nb(157_500)} — ${nb(283_500)} $ в год`,
    );
  });

  it('рубли и месяц; от/до', () => {
    expect(salaryLabelOf({ from: 120_000, currency: 'RUR' })).toBe(`от ${nb(120_000)} ₽ в месяц`);
    expect(salaryLabelOf({ to: 90_000, currency: 'RUB', period: 'month' })).toBe(
      `до ${nb(90_000)} ₽ в месяц`,
    );
    expect(salaryLabelOf({ from: 120_000, to: 120_000, currency: 'RUR' })).toBe(
      `${nb(120_000)} ₽ в месяц`,
    );
  });

  it('рубли меньше 15 000 без названного периода и час из текстового разбора не подписываются', () => {
    expect(salaryLabelOf({ from: 1_000, currency: 'RUR' })).toBe(`от ${nb(1_000)} ₽`);
    expect(salaryLabelOf({ from: 100, to: 150, currency: 'RUR' })).toBe('100 — 150 ₽');
    expect(salaryLabelOf({ from: 1_000, currency: 'RUR', period: 'month' })).toBe(
      `от ${nb(1_000)} ₽ в месяц`,
    );
    expect(salaryLabelOf({ from: 80, to: 80, currency: 'USD' }, ['rss'])).toBe('80 $');
    expect(salaryLabelOf({ from: 80, to: 80, currency: 'USD' }, ['json_api'])).toBe('80 $ в час');
    expect(salaryLabelOf({ from: 80, to: 80, currency: 'USD', period: 'hour' }, ['rss'])).toBe(
      '80 $ в час',
    );
  });

  it('неизвестный период не подписывается', () => {
    expect(salaryLabelOf({ from: 450, to: 450, currency: 'USD' })).toBe('450 $');
    expect(salaryLabelOf({ from: 200, to: 200, currency: 'USD', period: 'unknown' })).toBe('200 $');
  });

  it('обратный разбор: хвост не ломает сумму, знак и период', () => {
    const range = parseSalaryLabel(`${nb(157_500)} — ${nb(283_500)} $ в год`);
    expect(range).toEqual({ from: 157_500, to: 283_500, sign: '$', period: 'year' });
    expect(parseSalaryLabel('15 $ в час')).toEqual({ from: 15, sign: '$', period: 'hour' });
    expect(parseSalaryLabel(`от ${nb(120_000)} ₽ в месяц`)).toEqual({
      from: 120_000,
      sign: '₽',
      period: 'month',
    });
    // подпись прежних выпусков без периода читается как раньше
    expect(parseSalaryLabel(`${nb(1500)} — ${nb(2999)} USD`)).toEqual({
      from: 1500,
      to: 2999,
      sign: '$',
    });
    expect(normalizeSalaryLabel('1 500 — 2 999 USD в год')).toBe('1 500 — 2 999 $ в год');
  });

  it('чип «от 100 000 ₽» сравнивает месячную сумму', () => {
    const entry = (salaryLabel: string) => ({
      isRemote: false,
      salaryLabel,
      title: '',
      summary: '',
      publishedMs: 0,
    });
    expect(chipMatches('from-100k', entry(`от ${nb(120_000)} ₽ в месяц`), 0)).toBe(true);
    expect(chipMatches('from-100k', entry(`${nb(600_000)} — ${nb(1_000_000)} ₽ в год`), 0)).toBe(
      false,
    );
    expect(chipMatches('from-100k', entry(`${nb(1_800_000)} ₽ в год`), 0)).toBe(true);
    expect(chipMatches('from-100k', entry(`${nb(300)} ₽ в час`), 0)).toBe(false);
  });

  it('оценка страны: ставки в час в неё не входят, прежние подписи считаются как раньше', () => {
    const hourly = Array.from({ length: 40 }, (_, i) => `${10 + i} — ${20 + i} $ в час`);
    expect(countryPoolPay(hourly, '2026-12-16')).toBeUndefined();
    const yearly = Array.from(
      { length: 40 },
      (_, i) => `${nb(100_000 + i * 1000)} — ${nb(140_000 + i * 1000)} $`,
    );
    expect(countryPoolPay(yearly, '2026-12-16')?.period).toBe('year');
    const labelled = yearly.map((label) => `${label} в год`);
    expect(countryPoolPay(labelled, '2026-12-16')?.period).toBe('year');
  });
});
