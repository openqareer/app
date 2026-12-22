import { describe, expect, it } from 'vitest';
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
      '--report-unused-disable-directives-severity=off',
      '--no-warn-ignored',
      'server/a.ts',
    ]);
  });
});
