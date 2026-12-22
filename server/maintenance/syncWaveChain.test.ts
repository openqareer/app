import { afterEach, describe, expect, it, vi } from 'vitest';
import { scheduleNextWave } from './syncWaveChain';

describe('пауза между тактами (B903)', () => {
  afterEach(() => vi.useRealTimers());

  it('starts the wave after the pause', () => {
    vi.useFakeTimers();
    const run = vi.fn();
    const timers: NodeJS.Timeout[] = [];
    scheduleNextWave(timers, run, { delayMs: 7_000 });
    vi.advanceTimersByTime(6_999);
    expect(run).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(run).toHaveBeenCalledTimes(1);
    expect(timers).toHaveLength(0);
  });

  it('waits again while the thread is stalling: the pause timer itself fired late', () => {
    vi.useFakeTimers();
    const run = vi.fn();
    let lag = 1_500;
    scheduleNextWave([], run, { delayMs: 7_000, now: () => Date.now() + lag });
    lag = 1_500 + 1_200;
    vi.advanceTimersByTime(7_000);
    expect(run).not.toHaveBeenCalled();
    vi.advanceTimersByTime(7_000);
    expect(run).toHaveBeenCalledTimes(1);
  });
});
