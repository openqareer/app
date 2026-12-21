import { describe, expect, it } from 'vitest';
import { MAX_DUTY, pauseAfter } from './textNeedFillSchedule';

describe('B891: заполнение очереди не занимает цикл дольше своей доли', () => {
  it('пауза после шага даёт долю работы не выше MAX_DUTY', () => {
    for (const workMs of [5, 50, 120, 800]) {
      expect(workMs / (workMs + pauseAfter(workMs))).toBeLessThanOrEqual(MAX_DUTY + 1e-9);
    }
  });

  it('короткий шаг не ходит чаще раза в полсекунды', () => {
    expect(pauseAfter(1)).toBeGreaterThanOrEqual(500);
  });
});
