import { describe, expect, it } from 'vitest';
import { createLoopGate } from './loopGate';

const sampler = (utilization: number[]) => () => utilization.shift() ?? 0;

describe('B901: фоновый проход уступает занятому циклу', () => {
  it('свободный цикл пропускает, занятый нет', () => {
    const gate = createLoopGate({ sample: sampler([0.2, 0.9, 0.3]) });
    expect([gate(), gate(), gate()]).toEqual([true, false, true]);
  });

  it('после шести отказов подряд пропускает один шаг, чтобы проход не встал насовсем', () => {
    const gate = createLoopGate({ sample: () => 1 });
    const seen = Array.from({ length: 14 }, () => gate());
    expect(seen.flatMap((open, index) => (open ? [index] : []))).toEqual([6, 13]);
  });

  it('может уступать через раз', () => {
    const gate = createLoopGate({ sample: () => 1, maxDeferrals: 1 });
    expect([gate(), gate(), gate(), gate()]).toEqual([false, true, false, true]);
  });
});
