import { describe, expect, it } from 'vitest';
import { POLICIES, decideRerun } from './rerun-cancelled.mjs';

const DESKTOP = POLICIES['Desktop release'];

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

  it('merge_group тоже повторяется, push в Verify — нет', () => {
    const ended = [job('Cabinet specs (shard 1/4)', 'cancelled')];
    expect(decideRerun({ ...pr, event: 'merge_group' }, ended).rerun).toBe(true);
    expect(decideRerun({ ...pr, event: 'push' }, ended).rerun).toBe(false);
  });
});

describe('rerun-cancelled: Desktop release', () => {
  const desktop = { event: 'workflow_dispatch', conclusion: 'failure', run_attempt: 1 };
  const noRunner = { name: 'Build macOS (universal)', conclusion: 'cancelled', steps: [] };

  it('macOS-раннер не выдан (job cancelled без шагов) — перезапуск, до двух раз', () => {
    expect(decideRerun(desktop, [noRunner], DESKTOP).rerun).toBe(true);
    expect(decideRerun({ ...desktop, run_attempt: 2 }, [noRunner], DESKTOP).rerun).toBe(true);
    expect(decideRerun({ ...desktop, run_attempt: 3 }, [noRunner], DESKTOP).rerun).toBe(false);
  });

  it('итог прогона cancelled тоже считается, если шаги не шли', () => {
    expect(decideRerun({ ...desktop, conclusion: 'cancelled' }, [noRunner], DESKTOP).rerun).toBe(
      true,
    );
  });

  it('отмена посреди шагов (человек) и упавший шаг — без перезапуска', () => {
    const midway = { ...noRunner, steps: [{ conclusion: 'success' }, { conclusion: 'cancelled' }] };
    expect(decideRerun(desktop, [midway], DESKTOP).rerun).toBe(false);
    const failed = { name: 'Build Windows (x64)', conclusion: 'failure', steps: [] };
    expect(decideRerun(desktop, [noRunner, failed], DESKTOP).rerun).toBe(false);
  });
});
