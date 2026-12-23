import { describe, expect, it, vi } from 'vitest';
import { interfaceLocale } from '../../shared/i18n/t';
import { localMedian } from './catalogLocalMedian';

vi.mock('../../shared/i18n/t', async (original) => ({
  ...(await original<typeof import('../../shared/i18n/t')>()),
  interfaceLocale: vi.fn(() => 'en-US'),
}));

const group = (currency: string, sample: number, median = 65_000) => ({
  currency,
  period: 'year' as const,
  sample,
  median,
  low: 52_000,
  high: 81_000,
});
const stats = (...groups: ReturnType<typeof group>[]) => ({
  withSalary: 100,
  withRange: 90,
  groups,
});

describe('B918: медиана в валюте страны', () => {
  it('берёт группу вилок валюты города', () => {
    const median = localMedian('GBP', stats(group('USD', 200), group('GBP', 40)));
    expect(median).toMatchObject({ value: '£65,000', low: '£52,000', sample: 40 });
  });

  it('пишет число по языку страницы', () => {
    vi.mocked(interfaceLocale).mockReturnValueOnce('de-DE').mockReturnValueOnce('de-DE');
    expect(localMedian('EUR', stats(group('EUR', 40)))?.value).toBe('65.000\u00a0€');
  });

  it('нет вилок в этой валюте или их мало: медианы нет', () => {
    expect(localMedian('EUR', stats(group('USD', 200)))).toBeUndefined();
    expect(localMedian('EUR', stats(group('EUR', 29)))).toBeUndefined();
    expect(localMedian(undefined, stats(group('EUR', 40)))).toBeUndefined();
    expect(localMedian('EUR', undefined)).toBeUndefined();
  });
});
