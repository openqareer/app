import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createRoleRefreshScheduler,
  ROLE_REFRESH_MIN_GAP_MS,
  ROLE_REFRESH_PAUSE_MS,
} from './roleRefreshScheduler';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const setup = () => {
  const run = vi.fn(async (_candidateId: string) => {});
  return { run, scheduler: createRoleRefreshScheduler({ run, onFailure: vi.fn() }) };
};

describe('B941: пересчёт ролей после правок профиля', () => {
  it('серия правок даёт один пересчёт после паузы', async () => {
    const { run, scheduler } = setup();

    scheduler.schedule('a');
    scheduler.schedule('a');
    await vi.advanceTimersByTimeAsync(ROLE_REFRESH_PAUSE_MS - 1);
    expect(run).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);

    expect(run).toHaveBeenCalledTimes(1);
  });

  it('следующая серия ждёт часа с прошлого пересчёта, другой кандидат — нет', async () => {
    const { run, scheduler } = setup();
    scheduler.schedule('a');
    await vi.advanceTimersByTimeAsync(ROLE_REFRESH_PAUSE_MS);

    scheduler.schedule('a');
    scheduler.schedule('b');
    await vi.advanceTimersByTimeAsync(ROLE_REFRESH_PAUSE_MS);
    expect(run.mock.calls.map(([id]) => id)).toEqual(['a', 'b']);

    await vi.advanceTimersByTimeAsync(ROLE_REFRESH_MIN_GAP_MS);
    expect(run.mock.calls.map(([id]) => id)).toEqual(['a', 'b', 'a']);
  });

  it('после остановки ничего не запускается', async () => {
    const { run, scheduler } = setup();
    scheduler.schedule('a');
    scheduler.stop();
    await vi.advanceTimersByTimeAsync(ROLE_REFRESH_MIN_GAP_MS);

    expect(run).not.toHaveBeenCalled();
  });
});
