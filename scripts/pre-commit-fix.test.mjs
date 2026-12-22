import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { isUnlistedWalker } from './invariant-tests.mjs';
import { eslintFixRun, planFixes, prettierTargetsOf } from './pre-commit-fix.mjs';

const targets = ['package.json', 'e2e', 'scripts/check-changed.mjs'];

describe('pre-commit-fix: план', () => {
  it('форматирует только пути format:check, линтует код без .claude', () => {
    const plan = planFixes(
      ['e2e/a.spec.ts', 'src/x.tsx', 'README.md', 'package.json', '.claude/h.js'],
      new Set(),
      targets,
    );
    expect(plan.format).toEqual(['e2e/a.spec.ts', 'package.json']);
    expect(plan.lint).toEqual(['e2e/a.spec.ts', 'src/x.tsx']);
    expect(plan.skipped).toEqual([]);
  });

  it('файл с правками вне индекса не трогает и называет', () => {
    const plan = planFixes(['src/a.ts', 'src/b.ts'], new Set(['src/b.ts']), targets);
    expect(plan.lint).toEqual(['src/a.ts']);
    expect(plan.skipped).toEqual(['src/b.ts']);
  });

  it('пути prettier берутся из package.json', () => {
    const json = JSON.stringify({ scripts: { 'format:check': 'prettier --check a.json e2e' } });
    expect(prettierTargetsOf(json)).toEqual(['a.json', 'e2e']);
  });
});

describe('pre-commit-fix: eslint не грузит программу типов', () => {
  it('выключает правила по типам и не вырезает их eslint-disable', () => {
    const run = eslintFixRun(['server/a.ts']);
    expect(run.env).toEqual({ OQ_LINT_TYPES: '0' });
    expect(run.args).toEqual([
      '--fix',
      '--fix-type',
      'problem,suggestion,layout',
      '--max-warnings=0',
      '--report-unused-disable-directives-severity=off',
      '--no-warn-ignored',
      'server/a.ts',
    ]);
  });
});

// Строка собрана из частей: иначе этот файл сам считался бы обходящим папки.
const WALKING = `import { ${'readdir'}Sync } from 'node:fs';\n${'readdir'}Sync('.');\n`;

describe('isUnlistedWalker: тест, обходящий папку, должен быть в списке', () => {
  const walking = () => WALKING;

  it('называет новый тест и пропускает записанный, не тест и тест без обхода', () => {
    expect(isUnlistedWalker('server/new.test.ts', walking)).toBe(true);
    expect(isUnlistedWalker('scripts/ci-plan.test.mjs', walking)).toBe(false);
    expect(isUnlistedWalker('server/new.ts', walking)).toBe(false);
    expect(isUnlistedWalker('e2e/a.test.ts', walking)).toBe(false);
    expect(isUnlistedWalker('src/plain.test.tsx', () => 'it();')).toBe(false);
  });
});

describe('pre-commit: проверки файлов коммита', () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  // Под git-хуком GIT_DIR увёл бы эти вызовы в настоящий репозиторий.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')),
  );
  let repo;

  const git = (...args) => execFileSync('git', args, { cwd: repo, env, encoding: 'utf8' });
  const stage = (file, text) => {
    mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
    writeFileSync(path.join(repo, file), text);
    git('add', '--', file);
  };
  const hook = (extra = {}) =>
    spawnSync(process.execPath, ['scripts/pre-commit-fix.mjs'], {
      cwd: repo,
      env: { ...env, ...extra },
      encoding: 'utf8',
    });

  beforeEach(() => {
    repo = mkdtempSync(path.join(tmpdir(), 'oq-precommit-'));
    git('init', '-qb', 'main');
    mkdirSync(path.join(repo, 'scripts'));
    for (const name of ['pre-commit-fix.mjs', 'invariant-tests.mjs'])
      copyFileSync(path.join(here, name), path.join(repo, 'scripts', name));
    symlinkSync(path.join(here, '..', 'node_modules'), path.join(repo, 'node_modules'));
    writeFileSync(
      path.join(repo, 'package.json'),
      JSON.stringify({ type: 'module', scripts: { 'format:check': 'prettier --check src' } }),
    );
    writeFileSync(
      path.join(repo, 'eslint.config.mjs'),
      "export default [{ files: ['**/*.{js,ts}'], rules: { 'no-debugger': 'warn' } }];\n",
    );
  });

  afterEach(() => rmSync(repo, { recursive: true, force: true }));

  it('форматирует и пропускает чистый коммит', () => {
    stage('src/a.js', 'export const a   =  1\n');

    expect(hook().status).toBe(0);
    expect(git('show', ':src/a.js')).toBe('export const a = 1;\n');
  });

  it('останавливает коммит на остатке eslint и на ошибке разбора prettier', () => {
    stage('src/a.js', 'debugger;\n');
    expect(hook().stderr).toContain('коммит остановлен (eslint)');

    stage('src/a.js', 'export const = ;\n');
    expect(hook().status).toBe(1);
  });

  it('останавливает коммит с тестом, обходящим папку, и пускает записанный в список', () => {
    stage('server/walk.test.ts', WALKING);
    const stopped = hook();

    expect(stopped.status).toBe(1);
    expect(stopped.stderr).toContain('server/walk.test.ts');
    expect(stopped.stderr).toContain('invariant-tests.mjs');
    expect(hook({ SKIP_PRE_COMMIT: '1' }).status).toBe(0);
  });
});
