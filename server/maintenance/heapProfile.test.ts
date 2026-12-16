import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { startHeapProfile, tallyHeap, type HeapNode } from './heapProfile';
import { bundlePositions } from './bundlePositions';

const MB = 1024 * 1024;
const frame = (functionName: string) => ({
  functionName,
  url: 'file:///x.mjs',
  lineNumber: 0,
  columnNumber: 0,
});
const tree = (leafMb: number): HeapNode => ({
  callFrame: frame('(root)'),
  selfSize: 0,
  children: [
    {
      callFrame: frame('loadRegistry'),
      selfSize: MB,
      children: [{ callFrame: frame('readRows'), selfSize: leafMb * MB }],
    },
  ],
});
const placeOf = () => 'server/a.ts:1';

function fakeLog() {
  return { info: vi.fn(), warn: vi.fn() };
}

afterEach(() => vi.useRealTimers());

describe('heap profile report', () => {
  it('sums own bytes per function and keeps the call chain', () => {
    const tally = tallyHeap(tree(3), placeOf);

    expect(tally.total).toBe(4 * MB);
    expect(tally.self.get('readRows server/a.ts:1')).toBe(3 * MB);
    expect([...tally.chains.keys()]).toContain(
      'readRows server/a.ts:1 < loadRegistry server/a.ts:1 < (root) server/a.ts:1',
    );
  });

  it('reports on schedule, once per crossed threshold, with growth since the first line', async () => {
    vi.useFakeTimers();
    const log = fakeLog();
    let usedMb = 100;
    let leafMb = 2;
    const stop = await startHeapProfile(log, {
      placeOf,
      firstMs: 10,
      everyMs: 60_000,
      checkMs: 10,
      thresholdsMb: [1_200],
      heapUsedBytes: () => usedMb * MB,
      sampler: { start: async () => {}, profile: async () => tree(leafMb), stop: () => {} },
    });

    await vi.advanceTimersByTimeAsync(20);
    usedMb = 1_250;
    leafMb = 7;
    await vi.advanceTimersByTimeAsync(100);
    stop();

    const reports = log.info.mock.calls.map(([details]) => details);
    expect(reports.map((details) => details.reason)).toEqual(['interval', 'over_1200mb']);
    expect(reports[1]!.grown).toEqual([['readRows server/a.ts:1', 5]]);
    expect(reports[1]).toHaveProperty('largeObjectSpaceMb');
  });

  it('keeps the service alive when the profiler refuses to start or to answer', async () => {
    vi.useFakeTimers();
    const log = fakeLog();
    const refuse = async () => {
      throw new Error('no inspector');
    };

    await startHeapProfile(log, {
      sampler: { start: refuse, profile: refuse, stop: () => {} },
    });
    const stop = await startHeapProfile(log, {
      firstMs: 0,
      checkMs: 10,
      sampler: { start: async () => {}, profile: refuse, stop: () => {} },
    });
    await vi.advanceTimersByTimeAsync(20);
    stop();

    expect(log.warn.mock.calls.map(([, message]) => message)).toEqual([
      'heap-profile-failed',
      'heap-profile-failed',
    ]);
    expect(log.info).not.toHaveBeenCalled();
  });
});

describe('bundle positions', () => {
  it('names the source file and line of a frame in the minified bundle', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'oq-positions-'));
    writeFileSync(
      join(dir, 'leaf.js'),
      'export const answer = 1;\n\nexport function leaf() {\n  return "needle";\n}\n',
    );
    writeFileSync(
      join(dir, 'entry.js'),
      "import { leaf } from './leaf.js';\nconsole.log(leaf());\n",
    );
    const outfile = join(dir, 'out.mjs');
    const result = await build({
      entryPoints: [join(dir, 'entry.js')],
      bundle: true,
      format: 'esm',
      minifyWhitespace: true,
      sourcemap: 'external',
      sourcesContent: false,
      outfile,
    });
    expect(result.errors).toEqual([]);
    execFileSync('node', [
      '--input-type=module',
      '-e',
      `import { writePositions } from '${join(process.cwd(), 'scripts/bundlePositions.mjs')}'; writePositions('${outfile}');`,
    ]);
    const { readFileSync } = await import('node:fs');
    const lines = readFileSync(outfile, 'utf8').split('\n');
    const line = lines.findIndex((text) => text.includes('needle'));

    const found = bundlePositions()(`file://${outfile}`, line, lines[line]!.indexOf('needle'));

    expect(found).toMatch(/leaf\.js:4$/);
  });
});
