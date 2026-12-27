#!/usr/bin/env node
// Хуки берутся из той рабочей копии, где идёт коммит или push.
//
// Относительный core.hooksPath этого не даёт: приложение Claude, создавая копию, переводит его
// в абсолютный путь основной папки и пишет в config.worktree. Поэтому core.hooksPath не задаётся
// вовсе, а в общей .git/hooks лежат переходники на `<копия>/.githooks/<имя>`: при таком раскладе
// приложение само убирает переопределение в новой копии.
//
// Запуск: npm run hooks:install (и сам при npm install / npm ci вне CI).
import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const HOOK_NAMES = ['pre-commit', 'pre-push'];
const MARK = 'openqareer-hook-dispatcher';
// Установщик из веток до 27.12 переписывает файлы с меткой MARK своим переходником без запрета
// push в main. Эту метку он не знает, считает хук чужим и не трогает.
const PRE_PUSH_MARK = 'openqareer-pre-push-guard';

// До 27.12 на месте переходника pre-push лежал этот запрет, и установка его не трогала:
// проверка перед push не запускалась ни в одной копии.
const OLD_MAIN_GUARD = 'CPO 24.10: пуш в main';

// Запрет живёт в переходнике, а не в .githooks: он нужен и веткам со старым кодом. Хуки веток до
// 22.12 запускали все затронутые тесты — на общем Маке их пропускаем, эти тесты есть в CI.
const PRE_PUSH = `while read -r local_ref local_sha remote_ref remote_sha; do
  if [ "$remote_ref" = "refs/heads/main" ] && [ "$OPENQAREER_ALLOW_MAIN_PUSH" != "1" ]; then
    echo "pre-push: пуш в main запрещён (автовыкат на прод). Пушьте свою ветку и открывайте PR." >&2
    exit 1
  fi
done
`;
const SKIP_HEAVY = `grep -q '^exec node scripts/check-changed.mjs --no-e2e' "$hook" && exit 0
`;

const dispatcher = (name) => `#!/bin/sh
# ${name === 'pre-push' ? PRE_PUSH_MARK : MARK}: не править, переписывает scripts/install-git-hooks.mjs.
${name === 'pre-push' ? PRE_PUSH : ''}top=$(git rev-parse --show-toplevel) || exit 0
hook="$top/.githooks/${name}"
[ -x "$hook" ] || exit 0
${name === 'pre-push' ? SKIP_HEAVY : ''}exec "$hook" "$@"
`;

const isReplaceable = (text) =>
  [MARK, PRE_PUSH_MARK, OLD_MAIN_GUARD].some((mark) => text.includes(mark));

/** Значение core.hooksPath, которое ставили мы или приложение поверх нашего. */
const isOurs = (value) => value === '.githooks' || value.endsWith('/.githooks');

/** Git-хук выставляет GIT_DIR, и git ушёл бы в репозиторий хука вместо cwd. */
const env = () =>
  Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));

function gitOrEmpty(cwd, args) {
  try {
    return execFileSync('git', args, {
      cwd,
      env: env(),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
}

function writeDispatchers(hooksDir) {
  mkdirSync(hooksDir, { recursive: true });
  return HOOK_NAMES.flatMap((name) => {
    const file = path.join(hooksDir, name);
    if (existsSync(file) && !isReplaceable(readFileSync(file, 'utf8')))
      return [`${file}: чужой хук, не тронут — проверки ${name} не подключены`];
    writeFileSync(file, dispatcher(name));
    chmodSync(file, 0o755);
    return [];
  });
}

/** Общий config и config.worktree основной папки и каждой копии. */
function configFiles(commonDir) {
  const copies = path.join(commonDir, 'worktrees');
  const perCopy = existsSync(copies)
    ? readdirSync(copies).map((id) => path.join(copies, id, 'config.worktree'))
    : [];
  return ['config', 'config.worktree']
    .map((name) => path.join(commonDir, name))
    .concat(perCopy)
    .filter((file) => existsSync(file));
}

function dropOverride(cwd, file) {
  const value = gitOrEmpty(cwd, ['config', '--file', file, '--get', 'core.hooksPath']);
  if (!value) return [];
  if (!isOurs(value)) return [`${file}: core.hooksPath=${value} не наш, не тронут`];
  execFileSync('git', ['config', '--file', file, '--unset-all', 'core.hooksPath'], {
    cwd,
    env: env(),
  });
  return [];
}

export function installHooks(cwd) {
  const found = gitOrEmpty(cwd, ['rev-parse', '--git-common-dir']);
  if (!found) return { installed: false, warnings: [] };
  const commonDir = path.resolve(cwd, found);
  const warnings = [
    ...writeDispatchers(path.join(commonDir, 'hooks')),
    ...configFiles(commonDir).flatMap((file) => dropOverride(cwd, file)),
  ];
  return { installed: true, warnings };
}

function main(args) {
  // npm зовёт prepare и там, где хуки не нужны: в CI и при сборке из архива без .git.
  if (args.includes('--prepare') && process.env.CI) return;
  const { installed, warnings } = installHooks(process.cwd());
  for (const warning of warnings) console.error(`hooks: ${warning}`);
  if (installed) console.log('hooks: каждая рабочая копия берёт хуки из своей .githooks');
}

// Без argv[1] скрипт читают из stdin: git show origin/main:… | node --input-type=module
if (!process.argv[1] || import.meta.url === pathToFileURL(process.argv[1]).href)
  main(process.argv.slice(2));
