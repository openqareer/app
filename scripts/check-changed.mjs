#!/usr/bin/env node
// Быстрая локальная проверка по изменениям относительно origin/main.
//   npm run check:changed              — то же, что pre-push: дёшево, остальное в CI
//   npm run check:changed -- --full [--base origin/main] [--no-e2e] [--dry]
// --full только для разбора падения, которое не повторить иначе. Порядок: eslint (кэш) + prettier (кэш) + tsgo (инкрементально; tsc остаётся в `npm run build`) параллельно,
// затем затронутые unit-тесты (vitest related), затем затронутые e2e-спеки
// по e2e/impact-map.json (сборка без tsc — типы уже проверены шагом выше).
// CI остаётся строгим: полный lint, tsc, все тесты и `npm run build` с tsc.
// CHECK_E2E=0 пропускает e2e (так же, как --no-e2e).
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { planImpact } from './impact-tests.mjs';
import { enterQueue } from './lib/machine-queue.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bin = (name) => path.join(root, 'node_modules', '.bin', name);
const LINTABLE = /\.(ts|tsx|js|mjs|cjs|jsx)$/u;
const TYPED = /^(src|server|shared)\/.*\.(ts|tsx)$/u;
const BUILD_INPUT = /^(src|shared|public|index\.html|vite\.config\.ts|scripts\/prerender)/u;

function git(...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
}

function defaultBase() {
  try {
    git('rev-parse', '--verify', '--quiet', 'origin/main');
    return 'origin/main';
  } catch {
    return 'main';
  }
}

/** Изменённые файлы: коммиты ветки после merge-base, рабочее дерево и новые файлы. */
export function changedFiles(base) {
  const all = [
    ...git('diff', '--name-only', '--diff-filter=d', `${base}...HEAD`),
    ...git('diff', '--name-only', '--diff-filter=d', 'HEAD'),
    ...git('ls-files', '--others', '--exclude-standard'),
  ];
  return [...new Set(all)].filter((f) => fs.existsSync(path.join(root, f)));
}

function staticTargets(files, prettierTargets) {
  return {
    lintFiles: files.filter((f) => LINTABLE.test(f) && !f.startsWith('.claude/')),
    formatFiles: files.filter((f) => prettierTargets.some((t) => f === t || f.startsWith(`${t}/`))),
  };
}

// Новый тест, читающий дерево, надо записать в ci-plan: чаще всего это забывают.
const CI_PLAN_INPUT = /^(scripts|\.github)\/|^package\.json$|\.test\.(ts|tsx|mjs)$/u;

const UNIT_TEST = /^(src|server|shared|scripts|deploy)\/.*\.test\.(ts|tsx|mjs)$/u;
const UI_CODE = /^src\/.*\.(ts|tsx|css)$/u;
const SERVER_CODE = /^server\/.*\.ts$/u;
// Инварианты по 2–7 с процессора. Словарь, маршруты и ссылки на вакансии (scripts/i18n/catalogs,
// routeTableAccess, expiredPurgeCoverage, accountPurgeCoverage) стоят 35–55 с и остаются CI.
const UI_INVARIANTS = [
  'src/features/shell/productVocabulary.test.ts',
  'src/features/shell/copyBoundaries.test.ts',
  'src/features/shell/cssContract.test.ts',
];
const SERVER_INVARIANTS = ['server/data/bigTableAlter.test.ts'];
const HEAVY_TESTS = new Set([
  'scripts/i18n/catalogs.test.ts',
  'server/routes/routeTableAccess.test.ts',
  'server/routes/accountPurgeCoverage.test.ts',
  'server/vacancies/expiredPurgeCoverage.test.ts',
]);

/**
 * Чистая часть проверки до push. Половину красных прогонов тестов давали тесты из самой ветки
 * и инварианты дерева; тяжёлые и те, до которых правка дотягивается через импорты, — дело CI.
 */
export function planFast(files, prettierTargets) {
  const has = (pattern) => files.some((f) => pattern.test(f));
  const tests = [
    ...files.filter((f) => UNIT_TEST.test(f) && !HEAVY_TESTS.has(f)),
    ...(has(CI_PLAN_INPUT) ? ['scripts/ci-plan.test.mjs'] : []),
    ...(has(UI_CODE) ? UI_INVARIANTS : []),
    ...(has(SERVER_CODE) ? SERVER_INVARIANTS : []),
  ];
  return {
    ...staticTargets(files, prettierTargets),
    typecheck: has(TYPED) || files.includes('tsconfig.json'),
    i18n: has(UI_CODE),
    tests: [...new Set(tests)],
  };
}

// Пачка — столько файлов, сколько пускает быстрое место очереди (scripts/lib/machine-queue.mjs).
const CHUNK = 5;
const MAX_CHUNKS = 2;
export function testChunks(tests) {
  const taken = tests.slice(0, CHUNK * MAX_CHUNKS);
  const chunks = [];
  for (let i = 0; i < taken.length; i += CHUNK) chunks.push(taken.slice(i, i + CHUNK));
  return { chunks, left: tests.length - taken.length };
}

/** Чистая часть: какие шаги нужны для набора файлов. */
export function planChecks(files, impact, prettierTargets) {
  const unitTargets = [...new Set([...impact.unitFiles, ...impact.unitTests])];
  return {
    ...staticTargets(files, prettierTargets),
    typecheck: files.some((f) => TYPED.test(f) || f === 'tsconfig.json'),
    unitTargets,
    specs: impact.specs,
    projects: impact.projects,
    needsBuild: impact.specs.length > 0 && files.some((f) => BUILD_INPUT.test(f)),
  };
}

function prettierTargetsFromPackage() {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  return pkg.scripts['format:check'].split(/\s+/u).slice(2);
}

function run(label, cmd, args, env = {}, limitMs = 0) {
  const started = Date.now();
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      cwd: root,
      stdio: 'inherit',
      env: { ...process.env, ...env },
    });
    let late = false;
    const stop = () => {
      late = true;
      child.kill('SIGTERM');
    };
    const timer = limitMs > 0 ? setTimeout(stop, limitMs) : null;
    child.on('close', (exitCode) => {
      clearTimeout(timer);
      const code = late ? SKIPPED : exitCode;
      const secs = ((Date.now() - started) / 1000).toFixed(1);
      console.log(`[check:changed] ${label}: ${code === 0 ? 'ok' : `код ${code}`} за ${secs} с`);
      resolve({ label, code: code ?? 1 });
    });
  });
}

function eslintStep(files, cache, extra = []) {
  return [
    'eslint',
    bin('eslint'),
    [
      '--cache',
      '--cache-location',
      `node_modules/.cache/${cache}/`,
      '--max-warnings=0',
      '--no-warn-ignored',
      ...extra,
      ...files,
    ],
  ];
}

function staticSteps(plan) {
  const steps = [];
  if (plan.lintFiles.length) steps.push(eslintStep(plan.lintFiles, 'eslint'));
  if (plan.formatFiles.length)
    steps.push(['prettier', bin('prettier'), ['--cache', '--check', ...plan.formatFiles]]);
  if (plan.typecheck)
    steps.push([
      'tsgo',
      bin('tsgo'),
      [
        '--noEmit',
        '--incremental',
        '--tsBuildInfoFile',
        'node_modules/.cache/tsgo/tsconfig.tsbuildinfo',
      ],
    ]);
  return steps;
}

// Хук до push не стоит в очереди дольше PUSH_WAIT_S, а весь хук — дольше PUSH_BUDGET_MS (предел
// команды в сессии 2 минуты); код 75 — «не дождался» (scripts/lib/machine-queue.mjs).
const PUSH_WAIT_S = 20;
const PUSH_BUDGET_MS = 90_000;
const SKIPPED = 75;

// Локально тесты делят машину с другими сессиями: без лимита vitest и Playwright
// берут все ядра (19.11 хук pre-push довёл Mac до load 500). В CI лимита нет.
const LOCAL_WORKERS = 2;
export function localWorkerLimit(tool, env = process.env) {
  if (env.CI) return [];
  return tool === 'vitest' ? [`--maxWorkers=${LOCAL_WORKERS}`] : [`--workers=${LOCAL_WORKERS}`];
}

function e2eSteps(plan) {
  if (!plan.specs.length) return [];
  const steps = [];
  if (plan.needsBuild || !fs.existsSync(path.join(root, 'dist', 'index.html')))
    steps.push(['build:fast', 'npm', ['run', 'build:fast']]);
  const specs = plan.specs.map((s) => `e2e/${s}.spec.ts`);
  for (const project of plan.projects)
    steps.push([
      `e2e ${project}`,
      bin('playwright'),
      ['test', ...specs, `--project=${project}`, ...localWorkerLimit('playwright')],
    ]);
  return steps;
}

async function runSequential(steps, env) {
  for (const [label, cmd, args] of steps) {
    const r = await run(label, cmd, args, env);
    if (r.code !== 0) return r.code;
  }
  return 0;
}

function fastSteps(plan) {
  const { chunks, left } = testChunks(plan.tests);
  if (left > 0) console.log(`[check:fast] ещё ${left} тест-файлов проверит CI`);
  const steps = [];
  if (plan.lintFiles.length)
    steps.push(
      eslintStep(plan.lintFiles, 'eslint-fast', [
        '--report-unused-disable-directives-severity=off',
      ]),
    );
  steps.push(...staticSteps({ formatFiles: plan.formatFiles, lintFiles: [], typecheck: false }));
  if (plan.i18n) steps.push(['i18n', 'node', ['scripts/i18n/russianTextGate.mjs']]);
  chunks.forEach((files, i) =>
    steps.push([`тесты ${i + 1}/${chunks.length}`, bin('vitest'), ['run', ...files]]),
  );
  // Последним: чаще всех ждёт очередь, а тесты ветки ловят больше.
  if (plan.typecheck)
    steps.push(...queued(staticSteps({ formatFiles: [], lintFiles: [], typecheck: true })));
  return steps;
}

/** tsgo берёт память наравне со сборкой, поэтому идёт через очередь машины. */
const queued = (steps) =>
  steps.map(([label, cmd, args]) => [label, 'node', ['scripts/queued.mjs', 'heavy', cmd, ...args]]);

/**
 * Проверка до push: по одному процессу за раз. Занятая очередь или долгий шаг push не держат.
 * Правила ESLint по типам пропущены: программа TypeScript по server/ грузится минутами.
 */
async function runFast(files) {
  const plan = planFast(files, prettierTargetsFromPackage());
  console.log(
    `[check:fast] файлов ${files.length}, lint ${plan.lintFiles.length}, ` +
      `типы ${plan.typecheck ? 'да' : 'нет'}, тест-файлов ${plan.tests.length}`,
  );
  const env = { OQ_LINT_TYPES: '0', OQ_QUEUE_WAIT_S: String(PUSH_WAIT_S) };
  const deadline = Date.now() + PUSH_BUDGET_MS;
  for (const [label, cmd, stepArgs] of fastSteps(plan)) {
    const leftMs = deadline - Date.now();
    const { code } = leftMs > 0 ? await run(label, cmd, stepArgs, env, leftMs) : { code: SKIPPED };
    if (code === SKIPPED)
      console.warn(`[check:fast] ${label} пропущен: машина занята, CI проверит`);
    else if (code !== 0) return code;
  }
  return 0;
}

async function main() {
  const args = process.argv.slice(2);
  const i = args.indexOf('--base');
  const base = i >= 0 ? args[i + 1] : defaultBase();
  if (!args.includes('--full')) return runFast(changedFiles(base));
  const withE2e = !args.includes('--no-e2e') && process.env.CHECK_E2E !== '0';
  const files = changedFiles(base);
  const map = JSON.parse(fs.readFileSync(path.join(root, 'e2e/impact-map.json'), 'utf8'));
  const existing = fs
    .readdirSync(path.join(root, 'e2e'))
    .filter((n) => n.endsWith('.spec.ts'))
    .map((n) => n.replace('.spec.ts', ''));
  const plan = planChecks(files, planImpact(files, map, existing), prettierTargetsFromPackage());
  console.log(
    `[check:changed] база ${base}: файлов ${files.length}, lint ${plan.lintFiles.length}, ` +
      `типы ${plan.typecheck ? 'да' : 'нет'}, unit-целей ${plan.unitTargets.length}, ` +
      `e2e ${withE2e ? plan.specs.join(', ') || '—' : 'выключены'}`,
  );
  if (args.includes('--dry')) return 0;

  // B915: одно место на весь прогон и по одному процессу — память не складывается.
  enterQueue('heavy', { label: 'check:changed' });
  process.env.OQ_WIDE_TESTS = '1';
  const failed = await runSequential(staticSteps(plan));
  if (failed !== 0) return failed;
  if (plan.unitTargets.length) {
    const r = await run('unit', bin('vitest'), [
      'related',
      ...plan.unitTargets,
      '--run',
      '--passWithNoTests',
      ...localWorkerLimit('vitest'),
    ]);
    if (r.code !== 0) return r.code;
  }
  return withE2e ? runSequential(e2eSteps(plan)) : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((code) => process.exit(code));
}
