import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { assignShards } from './vitest-balanced-shards.mjs';
import weights from './vitest-shard-weights.json';

const files = ['slow.test.ts', 'a.test.ts', 'b.test.ts', 'c.test.ts', 'd.test.ts'];
const seconds = { 'slow.test.ts': 100, 'a.test.ts': 30, 'b.test.ts': 30 };

describe('assignShards: unit shards of equal measured duration (B901)', () => {
  it('gives every file to exactly one shard', () => {
    const shards = assignShards(files, seconds, 2);
    expect(shards.flat().sort()).toEqual([...files].sort());
  });
  it('keeps a very slow file alone while the rest share the other shard', () => {
    const [first, second] = assignShards(files, seconds, 2);
    expect(first).toEqual(['slow.test.ts']);
    expect(second).toEqual(['a.test.ts', 'b.test.ts', 'c.test.ts', 'd.test.ts']);
  });
  it('splits the same way whatever order the files arrive in', () => {
    expect(assignShards([...files].reverse(), seconds, 3)).toEqual(assignShards(files, seconds, 3));
  });
  it('spreads unmeasured files evenly', () => {
    expect(assignShards(['a', 'b', 'c', 'd'], {}, 2).map((s) => s.length)).toEqual([2, 2]);
  });
  it('keeps the recorded weights close to the tree', () => {
    const gone = Object.keys(weights).filter((file) => !existsSync(file));
    expect(gone.length).toBeLessThan(Object.keys(weights).length / 4);
  });
});
