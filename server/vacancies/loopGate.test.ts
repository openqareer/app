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

  it('своё время прохода занятостью цикла не считается', async () => {
    const spin = (ms: number) => {
      const until = performance.now() + ms;
      while (performance.now() < until);
    };
    await new Promise((done) => setImmediate(done));
    let own = 0;
    const counting = createLoopGate();
    const excluding = createLoopGate({ ownBusyMs: () => own });

    const started = performance.now();
    spin(1_500);
    own += performance.now() - started;
    await new Promise((done) => setTimeout(done, 300));

    expect([counting(), excluding()]).toEqual([false, true]);
  });

  it('может уступать через раз', () => {
    const gate = createLoopGate({ sample: () => 1, maxDeferrals: 1 });
    expect([gate(), gate(), gate(), gate()]).toEqual([false, true, false, true]);
  });
});
