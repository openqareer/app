// @vitest-environment node
import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { installHooks } from './install-git-hooks.mjs';

// Хук родительского репозитория передаёт GIT_DIR и GIT_INDEX_FILE: без очистки git тестов
// писал бы в настоящий репозиторий.
const env = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')),
);

let base;
let repo;

const git = (cwd, ...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8' }).trim();

const config = (cwd, ...args) => {
  try {
    return git(cwd, 'config', ...args);
  } catch {
    return '';
  }
};

function writeHook(cwd, name, mark) {
  mkdirSync(path.join(cwd, '.githooks'), { recursive: true });
  const file = path.join(cwd, '.githooks', name);
  writeFileSync(file, `#!/bin/sh\necho ${mark} > hook-ran.txt\n`);
  chmodSync(file, 0o755);
}

function commit(cwd) {
  writeFileSync(path.join(cwd, 'change.txt'), `${Math.random()}\n`);
  git(cwd, 'add', 'change.txt');
  git(cwd, 'commit', '-qm', 'change');
  const mark = path.join(cwd, 'hook-ran.txt');
  return existsSync(mark) ? readFileSync(mark, 'utf8').trim() : null;
}

function addWorktree(name) {
  const dir = path.join(base, name);
  git(repo, 'worktree', 'add', '-qb', name, dir);
  return dir;
}

beforeEach(() => {
  base = realpathSync(mkdtempSync(path.join(tmpdir(), 'oq-hooks-')));
  repo = path.join(base, 'repo');
  mkdirSync(repo);
  git(repo, 'init', '-qb', 'main');
  git(repo, 'config', 'user.email', 'test@example.test');
  git(repo, 'config', 'user.name', 'test');
  writeHook(repo, 'pre-commit', 'main-copy');
  git(repo, 'add', '.githooks');
  git(repo, 'commit', '-qm', 'init', '--no-verify');
});

afterEach(() => rmSync(base, { recursive: true, force: true }));

describe('install-git-hooks: every working copy runs its own hooks', () => {
  it('drops the absolute overrides that pin copies to the main folder', () => {
    const copy = addWorktree('copy');
    git(repo, 'config', 'core.hooksPath', path.join(repo, '.githooks'));
    git(repo, 'config', 'extensions.worktreeConfig', 'true');
    git(copy, 'config', '--worktree', 'core.hooksPath', path.join(repo, '.githooks'));
    writeHook(copy, 'pre-commit', 'own-copy');

    installHooks(copy);

    expect(config(repo, '--local', '--get', 'core.hooksPath')).toBe('');
    expect(config(copy, '--get', 'core.hooksPath')).toBe('');
    expect(commit(copy)).toBe('own-copy');
  });

  it('works in a copy created after the install, with nothing to set up', () => {
    installHooks(repo);
    const copy = addWorktree('later');
    writeHook(copy, 'pre-commit', 'later-copy');

    expect(commit(copy)).toBe('later-copy');
    expect(commit(repo)).toBe('main-copy');
  });

  it('lets a commit pass in a copy without the hook file', () => {
    installHooks(repo);
    const copy = addWorktree('bare-copy');
    rmSync(path.join(copy, '.githooks'), { recursive: true });

    expect(commit(copy)).toBeNull();
  });

  it('keeps a foreign hook and a foreign hooks path', () => {
    const foreign = path.join(repo, '.git', 'hooks', 'pre-push');
    writeFileSync(foreign, '#!/bin/sh\nexit 0\n');
    git(repo, 'config', 'core.hooksPath', '.husky');

    const report = installHooks(repo);

    expect(readFileSync(foreign, 'utf8')).toBe('#!/bin/sh\nexit 0\n');
    expect(config(repo, '--local', '--get', 'core.hooksPath')).toBe('.husky');
    expect(report.warnings).toHaveLength(2);
  });

  it('can be run twice', () => {
    installHooks(repo);
    expect(installHooks(repo).warnings).toEqual([]);
  });

  it('works on the folder it was given when a git hook exports GIT_DIR', () => {
    const other = path.join(base, 'other');
    git(base, 'init', '-qb', 'main', other);
    git(other, 'config', 'core.hooksPath', '.githooks');
    git(repo, 'config', 'core.hooksPath', '.githooks');
    const before = process.env.GIT_DIR;
    process.env.GIT_DIR = path.join(other, '.git');
    try {
      installHooks(repo);
    } finally {
      if (before === undefined) delete process.env.GIT_DIR;
      else process.env.GIT_DIR = before;
    }

    expect(config(other, '--local', '--get', 'core.hooksPath')).toBe('.githooks');
    expect(config(repo, '--local', '--get', 'core.hooksPath')).toBe('');
  });
});
