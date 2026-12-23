import { describe, expect, it } from 'vitest';
import { liveConsultantPrice } from './LiveConsultant';

// B881: час живого консультанта в долларах — $69 (решение владельца 20.12).
describe('B881: цена живого консультанта', () => {
  it('в рублях прежняя, в долларах $69', () => {
    expect(liveConsultantPrice('RUB')).toEqual({ rate: '5\u00a0000\u00a0₽', unit: 'в час' });
    expect(liveConsultantPrice('USD')).toEqual({ rate: '$69', unit: 'в час' });
  });
});
