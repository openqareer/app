import { describe, expect, it } from 'vitest';
import { withoutThousands } from './amountInput';

describe('сумма из поля (B845)', () => {
  it.each([
    ['250 000', '250000'],
    ['250\u00A0000', '250000'],
    ['250,000', '250000'],
    ['1.250.000', '1250000'],
    ['250', '250'],
  ])('%s → %s', (text, digits) => expect(withoutThousands(text)).toBe(digits));

  it.each(['250,5', '250,00', '25,0000', 'abc'])('%s не превращается в другое число', (text) =>
    expect(withoutThousands(text)).toBe(text),
  );
});
