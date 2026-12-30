import { describe, expect, it } from 'vitest';
import { createLoopSlices } from './loopSlices';

/** Каждый элемент стоит миллисекунду; запоминается самый долгий кусок без паузы. */
function world(sliceMs: number) {
  const state = { now: 0, since: 0, longest: 0, pauses: 0 };
  const slices = createLoopSlices({
    sliceMs,
    now: () => state.now,
    pause: async () => {
      state.longest = Math.max(state.longest, state.now - state.since);
      state.pauses += 1;
      // Другие шаги заняли поток надолго: их время куску не засчитывается.
      state.now += 5_000;
      state.since = state.now;
    },
  });
  const cost = () => {
    state.now += 1;
  };
  return { state, slices, cost };
}

const numbers = Array.from({ length: 5_000 }, (_, index) => index);

describe('обход кусками (B761)', () => {
  it('отдаёт поток по сроку и сохраняет порядок и состав', async () => {
    const { state, slices, cost } = world(300);

    const even = await slices.filter(numbers, (value) => {
      cost();
      return value % 2 === 0;
    });

    expect(even).toEqual(numbers.filter((value) => value % 2 === 0));
    expect(state.pauses).toBeGreaterThan(5);
    expect(state.longest).toBeLessThan(600);
  });

  it('короткие проходы подряд складываются в один кусок', async () => {
    const { state, slices, cost } = world(300);

    for (let pass = 0; pass < 10; pass += 1) await slices.forEach(numbers.slice(0, 200), cost);

    expect(state.pauses).toBeGreaterThanOrEqual(4);
    expect(state.longest).toBeLessThan(600);
  });

  it('короткий обход поток не отдаёт', async () => {
    const { state, slices } = world(300);

    await slices.forEach(numbers, () => undefined);
    await slices.rest();

    expect(state.pauses).toBe(0);
  });
});
