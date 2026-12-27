import { describe, expect, it } from 'vitest';
import { tickPlatforms } from './tickPlatforms';

describe('площадки такта в журнале (B911)', () => {
  it('считает снятые по потолку, отложенные и конец последнего чтения', () => {
    const platforms = tickPlatforms(
      [
        { provider: 'ats_gem', timedOut: false, endMs: 12_000 },
        { provider: 'ats_gem', timedOut: false, endMs: 340_600 },
        { provider: 'ats_gem', timedOut: true, endMs: 360_000 },
        { provider: 'fh_icims', timedOut: true, endMs: 120_000 },
      ],
      ['ats_ukg', 'ats_gem', 'ats_ukg'],
    );
    expect(platforms).toEqual({
      ats_gem: { timedOut: 1, deferred: 1, lastEndS: 341 },
      fh_icims: { timedOut: 1, deferred: 0 },
      ats_ukg: { timedOut: 0, deferred: 2 },
    });
  });
});
