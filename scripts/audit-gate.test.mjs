import { describe, expect, it } from 'vitest';
import { blockingAdvisories, classify, warningLine } from './audit-gate.mjs';

const advisory = (id, severity) => ({
  source: 1,
  title: `title ${id}`,
  url: `https://github.com/advisories/${id}`,
  severity,
});

const report = {
  vulnerabilities: {
    picomatch: { severity: 'high', via: [advisory('GHSA-aaaa', 'high')] },
    vite: { severity: 'high', via: ['picomatch', 'tinyglobby'] },
    glob: { severity: 'moderate', via: [advisory('GHSA-bbbb', 'moderate')] },
  },
};

const exception = [{ id: 'GHSA-aaaa', until: '2026-12-17', reason: 'no patch' }];

describe('audit gate', () => {
  it('blocks a high advisory with no exception', () => {
    expect(blockingAdvisories(report, [], '2026-11-17').map((item) => item.id)).toEqual([
      'GHSA-aaaa',
    ]);
  });

  it('lets a listed advisory through until its date, dependents included', () => {
    expect(blockingAdvisories(report, exception, '2026-12-17')).toEqual([]);
  });

  it('blocks again the day after the exception ends', () => {
    expect(blockingAdvisories(report, exception, '2026-12-18')).toHaveLength(1);
  });

  it('still blocks a different high advisory in the same package', () => {
    const second = {
      vulnerabilities: {
        picomatch: {
          severity: 'critical',
          via: [advisory('GHSA-aaaa', 'high'), advisory('GHSA-cccc', 'critical')],
        },
      },
    };
    expect(blockingAdvisories(second, exception, '2026-11-17').map((item) => item.id)).toEqual([
      'GHSA-cccc',
    ]);
  });
});

const reportOf = (entries) => ({
  vulnerabilities: Object.fromEntries(
    entries.map(([name, id]) => [name, { severity: 'high', via: [advisory(id, 'high')] }]),
  ),
});

/** Fake git and npm: the base branch holds `lock` and its audit prints `baseReport`. */
const fakeExec =
  ({ lock = 'base lock', baseReport = reportOf([]), fail } = {}) =>
  (command, args) => {
    const step = command === 'git' ? args[0] : 'audit';
    if (step === fail) throw new Error(`${step} failed`);
    if (step === 'rev-parse') return 'false\n';
    if (step === 'show') return args[1].endsWith('package-lock.json') ? lock : '{}';
    return step === 'audit' ? JSON.stringify(baseReport) : '';
  };

const run = (current, options = {}) =>
  classify(current, {
    baseRef: 'main',
    lock: 'change lock',
    exceptions: [],
    today: '2026-12-16',
    ...options,
    exec: fakeExec(options),
  });

const ids = (items) => items.map((item) => `${item.id}:${item.packageName}`);

describe('audit gate against the base branch', () => {
  const vite = reportOf([['vite', 'GHSA-aaaa']]);

  it('blocks an advisory the change adds', () => {
    const result = run(vite);
    expect(ids(result.added)).toEqual(['GHSA-aaaa:vite']);
    expect(result.inherited).toEqual([]);
  });

  it('only warns about an advisory the base branch already has', () => {
    const result = run(vite, { baseReport: vite });
    expect(result.added).toEqual([]);
    expect(ids(result.inherited)).toEqual(['GHSA-aaaa:vite']);
  });

  it('blocks a new vulnerable package under an advisory the base already has', () => {
    const current = reportOf([
      ['vite', 'GHSA-aaaa'],
      ['vite-fork', 'GHSA-aaaa'],
    ]);
    const result = run(current, { baseReport: vite });
    expect(ids(result.added)).toEqual(['GHSA-aaaa:vite-fork']);
    expect(ids(result.inherited)).toEqual(['GHSA-aaaa:vite']);
  });

  it('skips the second audit when the lockfile is the base one', () => {
    const result = run(vite, { lock: 'base lock', fail: 'audit' });
    expect(result.added).toEqual([]);
    expect(ids(result.inherited)).toEqual(['GHSA-aaaa:vite']);
    expect(result.baseError).toBeUndefined();
  });

  it.each(['fetch', 'show', 'audit'])('stays strict when base %s fails', (fail) => {
    const result = run(vite, { baseReport: vite, fail });
    expect(ids(result.added)).toEqual(['GHSA-aaaa:vite']);
    expect(result.baseError).toContain(`${fail} failed`);
  });

  it('stays strict when the base audit returns no report', () => {
    const result = run(vite, { baseReport: { error: { code: 'ENETWORK' } } });
    expect(ids(result.added)).toEqual(['GHSA-aaaa:vite']);
    expect(result.baseError).toContain('ENETWORK');
  });

  it('stays strict without a base ref', () => {
    expect(run(vite, { baseReport: vite, baseRef: undefined }).added).toHaveLength(1);
  });

  it('keeps dated exceptions on both sides', () => {
    const live = run(vite, { exceptions: exception });
    expect([...live.added, ...live.inherited]).toEqual([]);
    expect(run(vite, { exceptions: exception, today: '2026-12-18' }).added).toHaveLength(1);
  });

  it('writes a GitHub warning naming the advisory and the package', () => {
    const [item] = run(vite, { baseReport: vite }).inherited;
    expect(warningLine(item)).toMatch(/^::warning title=.*::high GHSA-aaaa in vite — /);
  });
});
