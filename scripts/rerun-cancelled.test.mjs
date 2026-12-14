import { describe, expect, it } from 'vitest';
import { decideRerun } from './rerun-cancelled.mjs';

const pr = { event: 'pull_request', conclusion: 'failure', run_attempt: 1 };
const job = (name, conclusion) => ({ name, conclusion });

describe('rerun-cancelled', () => {
  it('отмены шардов без упавших задач — перезапуск', () => {
    const decision = decideRerun(pr, [
      job('Cabinet specs (shard 1/4)', 'cancelled'),
      job('Cabinet specs (shard 4/4)', 'timed_out'),
      job('Cabinet specs (shard 2/4)', 'success'),
      job('Verify', 'failure'),
    ]);
    expect(decision.rerun).toBe(true);
    expect(decision.reason).toContain('(shard 1/4): cancelled');
  });

  it('упавший шард по существу — автору, без перезапуска', () => {
    const decision = decideRerun(pr, [
      job('Cabinet specs (shard 3/4)', 'failure'),
      job('Cabinet specs (shard 1/4)', 'cancelled'),
      job('Verify', 'failure'),
    ]);
    expect(decision.rerun).toBe(false);
    expect(decision.reason).toContain('shard 3/4');
  });

  it('вторая попытка, не PR, отменённый целиком прогон — без перезапуска', () => {
    const ended = [job('Cabinet specs (shard 1/4)', 'cancelled')];
    expect(decideRerun({ ...pr, run_attempt: 2 }, ended).rerun).toBe(false);
    expect(decideRerun({ ...pr, event: 'push' }, ended).rerun).toBe(false);
    expect(decideRerun({ ...pr, conclusion: 'cancelled' }, ended).rerun).toBe(false);
  });

  it('красный без отмен не перезапускается', () => {
    expect(decideRerun(pr, [job('Verify', 'failure')]).rerun).toBe(false);
  });
});
