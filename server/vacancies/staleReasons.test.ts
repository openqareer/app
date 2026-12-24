import { describe, expect, it } from 'vitest';
import { STALE_AFTER_MS, tallyStaleReasons } from './staleReasons';

const NOW = Date.parse('2026-12-24T12:00:00Z');
const source = (id: string, ageMs: number | undefined, enabled = true) => ({
  id,
  enabled,
  lastSyncAt: ageMs === undefined ? undefined : new Date(NOW - ageMs).toISOString(),
});

describe('tallyStaleReasons', () => {
  const old = STALE_AFTER_MS + 1;

  it('counts each stale source under its first matching reason with one example', () => {
    const sources = [source('a', old), source('b', old), source('c', old), source('d', old)];

    const tally = tallyStaleReasons(sources, NOW, [
      ['board', ({ id }) => id === 'a' || id === 'b'],
      ['dead', ({ id }) => id === 'b' || id === 'c'],
    ]);

    expect(tally).toEqual({
      board: { count: 2, example: 'a' },
      dead: { count: 1, example: 'c' },
      other: { count: 1, example: 'd' },
    });
  });

  it('skips fresh, never read and disabled sources', () => {
    const sources = [
      source('fresh', 60_000),
      source('never', undefined),
      source('off', old, false),
    ];

    expect(tallyStaleReasons(sources, NOW, [])).toEqual({});
  });
});
