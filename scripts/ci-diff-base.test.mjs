import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { diffBase } from './ci-diff-base.mjs';

// A git hook exports GIT_DIR and friends, which would point these calls at the real repository.
const env = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')),
);

let repo;

const git = (...args) => execFileSync('git', args, { cwd: repo, env, encoding: 'utf8' }).trim();

function commit(file, message) {
  writeFileSync(join(repo, file), `${message}\n`);
  git('add', file);
  git('commit', '-qm', message);
  return git('rev-parse', 'HEAD');
}

/** Leaves HEAD on what CI checks out: the PR head merged into main as it was then. */
function mergeRef() {
  git('init', '-qb', 'main');
  git('config', 'user.email', 'ci@example.test');
  git('config', 'user.name', 'ci');
  git('config', 'commit.gpgsign', 'false');
  const base = commit('shared-fixture.ts', 'base');
  git('checkout', '-qb', 'pr');
  commit('screen.css', 'pr change');
  git('checkout', '-q', '--detach', base);
  git('merge', '-q', '--no-ff', '--no-edit', 'pr');
  git('update-ref', 'refs/remotes/origin/main', base);
  return { base, merge: git('rev-parse', 'HEAD') };
}

describe('diffBase: the light run diffs against where the merge ref left the base branch', () => {
  beforeEach(() => {
    repo = mkdtempSync(join(tmpdir(), 'ci-diff-base-'));
  });

  afterEach(() => {
    rmSync(repo, { recursive: true, force: true });
  });

  it('is the base commit of the merge ref', () => {
    const { base } = mergeRef();
    expect(diffBase('main', { cwd: repo, env })).toBe(base);
  });

  it('stays there when main moves on, so foreign commits stay out of the diff', () => {
    const { base, merge } = mergeRef();
    git('checkout', '-q', 'main');
    git('update-ref', 'refs/remotes/origin/main', commit('shared-fixture.ts', 'someone else'));
    git('checkout', '-q', merge);

    expect(diffBase('main', { cwd: repo, env })).toBe(base);
    expect(git('diff', '--name-only', diffBase('main', { cwd: repo, env }))).toBe('screen.css');
  });

  it('fails instead of answering with an empty base', () => {
    mergeRef();
    expect(() => diffBase('no-such-branch', { cwd: repo, env })).toThrow();
  });
});

describe('the workflow picks affected tests from that base', () => {
  const workflow = readFileSync('.github/workflows/verify-and-deploy.yml', 'utf8');

  it('never diffs against the moving tip of the base branch', () => {
    expect(workflow).not.toMatch(/--(only-)?changed[= ]"?origin\//);
  });

  it('resolves the base both where tests are counted and where they run', () => {
    expect(workflow.match(/node scripts\/ci-diff-base\.mjs/g)).toHaveLength(2);
  });
});
