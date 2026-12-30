import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { countSiteProcesses, waitForSingleSiteProcess } from './sitemapDeployWait';

const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function fakeProc(processes: Record<string, string[]>): string {
  const root = mkdtempSync(join(tmpdir(), 'oq-proc-'));
  roots.push(root);
  for (const [pid, argv] of Object.entries(processes)) {
    mkdirSync(join(root, pid));
    writeFileSync(join(root, pid, 'cmdline'), `${argv.join('\0')}\0`);
  }
  return root;
}

const slot = (port: number) => ['/opt/node/bin/node', `/srv/openqareer/slots/${port}/server.mjs`];

function fakeLog() {
  return { info: vi.fn(), error: vi.fn() };
}

describe('countSiteProcesses', () => {
  it('counts only site servers', () => {
    const root = fakeProc({
      '10': slot(3210),
      '11': slot(3211),
      '12': ['/opt/node/bin/node', '/srv/openqareer/maintenance/maintenance.mjs'],
      '13': ['bash', '-c', 'echo /srv/openqareer/slots/3210/server.mjs'],
      self: slot(3210),
    });
    mkdirSync(join(root, '14'));

    expect(countSiteProcesses(root)).toBe(2);
  });

  it('is zero where there is no /proc', () => {
    expect(countSiteProcesses(join(tmpdir(), 'oq-no-such-proc'))).toBe(0);
  });
});

describe('waitForSingleSiteProcess', () => {
  it('starts at once with one site process', async () => {
    const log = fakeLog();

    await expect(waitForSingleSiteProcess(log, { count: () => 1 })).resolves.toBe(true);
    expect(log.info).not.toHaveBeenCalled();
  });

  it('waits until the second process is gone', async () => {
    const log = fakeLog();
    const counts = [2, 2, 1];
    const sleep = vi.fn(async () => undefined);

    await expect(
      waitForSingleSiteProcess(log, { count: () => counts.shift()!, sleep }),
    ).resolves.toBe(true);
    expect(sleep).toHaveBeenCalledTimes(2);
    expect(log.info.mock.calls.map((call) => call[1])).toEqual([
      'catalog-sitemaps-waiting',
      'catalog-sitemaps-resumed',
    ]);
  });

  it('starts anyway after the upper limit, so the sitemap is not lost', async () => {
    const log = fakeLog();
    const sleep = vi.fn(async () => undefined);

    await expect(waitForSingleSiteProcess(log, { count: () => 2, sleep })).resolves.toBe(true);
    expect(sleep).toHaveBeenCalledTimes(15);
    expect(log.error).toHaveBeenCalledWith(
      { reason: 'two-site-processes', waitedMs: 30 * 60_000 },
      'catalog-sitemaps-wait-limit',
    );
  });

  it('does not start once the job is stopped', async () => {
    const stopping = new AbortController();
    stopping.abort();

    await expect(
      waitForSingleSiteProcess(fakeLog(), { count: () => 2, signal: stopping.signal }),
    ).resolves.toBe(false);
  });
});
