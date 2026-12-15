#!/usr/bin/env node
// B859: проверка, что собранный выпуск запускается без node_modules. Берёт тот же архив, который
// уходит на сервер, распаковывает в пустую папку вне репозитория (у родителей нет node_modules),
// запускает server.mjs с временной базой и ждёт 200 на /health; остальные процессы выпуска
// (maintenance.mjs, воркеры, утилиты) загружаются до первой же ошибки модулей. Любое падение при
// старте — ненулевой код выхода.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const MODULE_ERROR = /ERR_MODULE_NOT_FOUND|Cannot find (module|package)|ERR_PACKAGE_PATH_NOT_EXPORTED/u;
const HEALTH_TIMEOUT_MS = 30_000;
const LOAD_WINDOW_MS = 3_000;

function fail(message) {
  console.error(`release-start: FAIL ${message}`);
  process.exit(1);
}

function assertNoNodeModulesAbove(dir) {
  for (let current = realpathSync(dir); ; current = dirname(current)) {
    if (existsSync(join(current, 'node_modules'))) fail(`node_modules найден в ${current}: проверка не изолирована`);
    if (dirname(current) === current) return;
  }
}

function startProcess(root, entry, env) {
  const child = spawn(process.execPath, [join(root, entry)], {
    cwd: root,
    env,
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', (chunk) => (output += chunk));
  child.stderr.on('data', (chunk) => (output += chunk));
  const stop = () => {
    try {
      process.kill(-child.pid, 'SIGKILL');
    } catch {
      // уже завершился
    }
  };
  return { child, stop, output: () => output };
}

async function waitHealth(port, running) {
  const deadline = Date.now() + HEALTH_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (running.child.exitCode !== null) fail(`server.mjs завершился с кодом ${running.child.exitCode}:\n${running.output()}`);
    try {
      const response = await fetch(`http://127.0.0.1:${port}/health`);
      if (response.status === 200) return;
    } catch {
      // ещё не слушает
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  fail(`server.mjs не ответил 200 на /health за ${HEALTH_TIMEOUT_MS} мс:\n${running.output()}`);
}

async function loadOthers(root, env) {
  const entries = readdirSync(root).filter((name) => name.endsWith('.mjs') && name !== 'server.mjs');
  for (const entry of entries) {
    const running = startProcess(root, entry, env);
    await new Promise((r) => setTimeout(r, LOAD_WINDOW_MS));
    running.stop();
    if (MODULE_ERROR.test(running.output())) fail(`${entry} не загрузил модули:\n${running.output()}`);
    console.log(`release-start: ok — ${entry} загрузился`);
  }
}

async function main() {
  const archive = process.argv[2];
  if (!archive || !existsSync(archive)) fail('укажите путь к архиву выпуска: check-release-starts.mjs <archive.tar.gz>');
  const root = mkdtempSync(join(tmpdir(), 'oq-release-'));
  assertNoNodeModulesAbove(root);
  const untar = spawnSync('tar', ['-xzf', resolve(archive), '-C', root]);
  if (untar.status !== 0) fail(`не удалось распаковать архив: ${untar.stderr}`);
  const port = 3_200 + Math.floor(Math.random() * 500);
  const env = {
    PATH: process.env.PATH,
    HOME: root,
    OPENQAREER_PORT: String(port),
    OPENQAREER_DATABASE_PATH: join(root, 'start-check.db'),
    OPENQAREER_OPENAI_API_KEY: 'start-check-key-that-is-long-enough',
    OPENQAREER_OPENROUTER_API_KEY: 'start-check-key-that-is-long-enough',
    OPENQAREER_PREVIEW_API_TOKEN: 'start-check-preview-token-at-least-thirty-two-chars',
    OPENQAREER_DATA_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString('base64'),
  };
  const server = startProcess(root, 'server.mjs', env);
  try {
    await waitHealth(port, server);
    console.log('release-start: ok — server.mjs отвечает 200 на /health');
  } finally {
    server.stop();
  }
  await loadOthers(root, { ...env, OPENQAREER_PORT: String(port + 1) });
  rmSync(root, { recursive: true, force: true });
  console.log('release-start: PASS');
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
