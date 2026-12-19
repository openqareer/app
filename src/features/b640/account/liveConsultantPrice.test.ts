import { describe, expect, it } from 'vitest';
import { liveConsultantPrice } from './LiveConsultant';

// B881: долларовую цену живого консультанта владелец ещё не назвал — не показываем никакую.
describe('B881: цена живого консультанта', () => {
  it('в рублях прежняя, в долларах цены нет', () => {
    expect(liveConsultantPrice('RUB')).toEqual({ rate: '5\u00a0000\u00a0₽', unit: 'час' });
    expect(liveConsultantPrice('USD')).toBeNull();
  });
});
