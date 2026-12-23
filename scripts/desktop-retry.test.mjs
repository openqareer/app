import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAX_RETRIES, decideRetry } from './desktop-retry.mjs';
import { appPathsOf, decideRelease } from './desktop-release-due.mjs';

const noRunner = { name: 'Build macOS (universal)', conclusion: 'cancelled', steps: [] };
const built = {
  name: 'Build Windows (x64)',
  conclusion: 'success',
  steps: [{ conclusion: 'success' }],
};
const run = (over = {}) => ({ attempt: 0, newerRuns: 0, jobs: [noRunner, built], ...over });

describe('desktop-retry (B851)', () => {
  it('раннер не выдан (job отменён без единого шага) — новый запуск, не больше двух раз', () => {
    expect(decideRetry(run()).retry).toBe(true);
    expect(decideRetry(run({ attempt: MAX_RETRIES - 1 })).retry).toBe(true);
    expect(decideRetry(run({ attempt: MAX_RETRIES })).retry).toBe(false);
  });

  // Новый запуск вытеснил бы ожидающий более новый: в группе concurrency ждёт только один.
  it('есть запуск новее — не повторяется', () => {
    expect(decideRetry(run({ newerRuns: 1 })).retry).toBe(false);
  });

  it('отмена посреди шагов и упавшая сборка — без повтора', () => {
    const midway = { ...noRunner, steps: [{ conclusion: 'success' }, { conclusion: 'cancelled' }] };
    expect(decideRetry(run({ jobs: [midway, built] })).retry).toBe(false);
    const failed = { ...built, conclusion: 'failure' };
    expect(decideRetry(run({ jobs: [noRunner, failed] })).retry).toBe(false);
  });

  it('всё собралось — повторять нечего', () => {
    expect(decideRetry(run({ jobs: [built] })).retry).toBe(false);
  });
});

describe('desktop-release.yml', () => {
  const workflow = readFileSync(
    new URL('../.github/workflows/desktop-release.yml', import.meta.url),
    'utf8',
  );
  const job = workflow.slice(workflow.indexOf('\n  retry:'));

  // Выпуски запускает деплой с GITHUB_TOKEN: события workflow_run для них нет, повтор —
  // только из самого запуска; отменённый человеком запуск не повторяется.
  it('повтор — job внутри выпуска, не для отменённого запуска и не для PR', () => {
    expect(job).toContain('!cancelled()');
    expect(job).toContain("github.event_name != 'pull_request'");
    expect(job).toContain('actions: write');
    expect(job).toContain('gh workflow run desktop-release.yml');
    expect(job).toContain('-f attempt=');
  });

  it('PR, меняющий загрузку sing-box, собирает оба клиента', () => {
    expect(workflow).toContain("      - 'scripts/download-sing-box-sidecars.sh'");
  });
});

describe('desktop release: once in two hours, not after every deploy (B901)', () => {
  const read = (name) =>
    readFileSync(new URL(`../.github/workflows/${name}`, import.meta.url), 'utf8');
  const release = read('desktop-release.yml');

  it('the deploy job starts a release only through the due check', () => {
    const deploy = read('verify-and-deploy.yml');
    expect(deploy).toContain('node deploy-src/scripts/desktop-release-due.mjs');
    expect(deploy.match(/gh workflow run desktop-release\.yml/g)).toHaveLength(1);
    expect(deploy).toMatch(/start\*\)\s+gh workflow run desktop-release\.yml/);
  });
  it('a schedule starts it every two hours', () => {
    expect(release).toMatch(/schedule:\n\s+(#.*\n\s+)*- cron: '\d+ \*\/2 \* \* \*'/);
  });
  it('a scheduled run releases the commit production serves', () => {
    expect(release).toContain('https://openqareer.com/health');
    // Every job builds the commit the plan chose, not the head of main.
    expect(release.match(/RELEASE_SHA: \$\{\{ needs\.plan\.outputs\.sha \}\}/g)).toHaveLength(4);
  });
});

describe('desktop release after a deploy (B901, 22.12: the schedule never fired)', () => {
  const NOW = Date.parse('2026-12-22T09:00:00Z');
  const ago = (minutes) => new Date(NOW - minutes * 60_000).toISOString();
  const input = (over = {}) => ({
    now: NOW,
    publishedAt: ago(130),
    changedFiles: ['src/app.tsx'],
    appPaths: ['src', 'package.json'],
    runs: [{ createdAt: ago(150), status: 'completed' }],
    ...over,
  });

  it('starts when the release is older than two hours and the app changed', () => {
    expect(decideRelease(input()).start).toBe(true);
  });
  it('waits out the two hours since the last publication', () => {
    expect(decideRelease(input({ publishedAt: ago(100) })).start).toBe(false);
  });
  it('skips a server-only change', () => {
    const changedFiles = ['server/index.ts', 'srcx/a.ts', 'package.json.bak'];
    expect(decideRelease(input({ changedFiles })).start).toBe(false);
  });
  it('starts when the list of changed files is unknown or cut off', () => {
    expect(decideRelease(input({ changedFiles: null })).start).toBe(true);
    const changedFiles = Array.from({ length: 300 }, (_, i) => `server/${i}.ts`);
    expect(decideRelease(input({ changedFiles })).start).toBe(true);
  });
  it('does not start over a release that runs or ran within two hours', () => {
    const running = [{ createdAt: ago(600), status: 'in_progress' }];
    expect(decideRelease(input({ runs: running })).start).toBe(false);
    // A failed build leaves the publication old: without this every deploy would rebuild.
    const failed = [{ createdAt: ago(30), status: 'completed' }];
    expect(decideRelease(input({ runs: failed })).start).toBe(false);
  });
  it('leaves an unreadable publication to the schedule', () => {
    expect(decideRelease(input({ publishedAt: '' })).start).toBe(false);
  });
  it('reads the app paths from the release workflow', () => {
    const paths = appPathsOf(
      readFileSync(new URL('../.github/workflows/desktop-release.yml', import.meta.url), 'utf8'),
    );
    expect(paths).toContain('src');
    expect(paths).toContain('scripts/build-desktop-dist.ts');
    expect(paths).not.toContain('server');
  });
});
