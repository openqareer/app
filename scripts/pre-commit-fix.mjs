#!/usr/bin/env node
// B851: перед коммитом — prettier --write и eslint --fix на файлы из индекса (секунды).
// CI падал на неотформатированных файлах и мелких правилах eslint, которые чинятся автоматически.
// Форматируются только те пути, что проверяет `npm run format:check` (остальное в репозитории
// не под prettier); eslint — по тем же расширениям, что и check-changed. Файл с изменениями вне
// индекса не трогаем: правка добавила бы в коммит то, что автор не выбирал.
// Обход одного коммита: SKIP_PRE_COMMIT=1 git commit.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LINTABLE = /\.(ts|tsx|js|mjs|cjs|jsx)$/u;

/** Чистая часть: что из индекса форматировать и что линтовать. */
export function planFixes(staged, unstaged, prettierTargets) {
  const skipped = staged.filter((file) => unstaged.has(file));
  const free = staged.filter((file) => !unstaged.has(file));
  return {
    format: free.filter((file) =>
      prettierTargets.some((target) => file === target || file.startsWith(`${target}/`)),
    ),
    lint: free.filter((file) => LINTABLE.test(file) && !file.startsWith('.claude/')),
    skipped,
  };
}

export function prettierTargetsOf(packageJson) {
  return JSON.parse(packageJson).scripts['format:check'].split(/\s+/u).slice(2);
}

function lines(root, ...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
}

function run(root, tool, args, env = {}) {
  const result = spawnSync(path.join(root, 'node_modules', '.bin', tool), args, {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });
  return result.status === 0;
}

/** Правила по типам при коммите не нужны: программа TypeScript по server/ грузится минутами. */
export function eslintFixRun(files) {
  return {
    args: [
      '--fix',
      // Без `directive`: иначе вырежет eslint-disable выключенных здесь правил по типам.
      '--fix-type',
      'problem,suggestion,layout',
      '--report-unused-disable-directives-severity=off',
      '--no-warn-ignored',
      ...files,
    ],
    env: { OQ_LINT_TYPES: '0' },
  };
}

function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  if (process.env.SKIP_PRE_COMMIT === '1') return 0;
  const staged = lines(root, 'diff', '--cached', '--name-only', '--diff-filter=ACMR');
  if (staged.length === 0) return 0;
  const unstaged = new Set(lines(root, 'diff', '--name-only'));
  const targets = prettierTargetsOf(readFileSync(path.join(root, 'package.json'), 'utf8'));
  const plan = planFixes(staged, unstaged, targets);
  for (const file of plan.skipped)
    console.error(`pre-commit: ${file} имеет правки вне индекса — пропущен, поправьте вручную`);
  if (plan.format.length > 0) run(root, 'prettier', ['--write', ...plan.format]);
  // eslint --fix чинит, что умеет; остаток увидит pre-push и CI, коммит не блокируем.
  if (plan.lint.length > 0) {
    const { args, env } = eslintFixRun(plan.lint);
    run(root, 'eslint', args, env);
  }
  const fixed = [...new Set([...plan.format, ...plan.lint])];
  if (fixed.length > 0) execFileSync('git', ['add', '--', ...fixed], { cwd: root });
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  process.exit(main());
