import { describe, expect, it } from 'vitest';
import { supersededRuns } from './ci-supersede.mjs';

const ref = (pr, base) => `gh-readonly-queue/main/pr-${pr}-${base}`;
const run = (id, branch, status = 'in_progress') => ({ id, head_branch: branch, status });
const self = { id: 30, ref: `refs/heads/${ref(1848, 'bbb')}` };

describe('superseded merge queue runs', () => {
  it('returns older unfinished runs of the same PR, whatever base they were built on', () => {
    const runs = [
      run(10, ref(1848, 'aaa')),
      run(20, ref(1848, 'bbb'), 'queued'),
      run(25, ref(1848, 'aaa'), 'pending'),
    ];

    expect(supersededRuns(self, runs)).toEqual([10, 20, 25]);
  });

  it('keeps finished runs, newer runs, itself and other PRs', () => {
    const runs = [
      run(10, ref(1848, 'aaa'), 'completed'),
      run(30, ref(1848, 'bbb')),
      run(40, ref(1848, 'ccc')),
      run(11, ref(184, 'aaa')),
      run(12, ref(1842, 'aaa')),
      run(13, 'main'),
    ];

    expect(supersededRuns(self, runs)).toEqual([]);
  });

  it('does nothing outside the merge queue', () => {
    expect(supersededRuns({ id: 30, ref: 'refs/heads/main' }, [run(10, 'main')])).toEqual([]);
  });
});
