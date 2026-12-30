// Одна очередь тяжёлых прогонов на машину (B915). Памяти 16 ГБ, а tsc, tsgo, ESLint по типам,
// сборка и большой прогон тестов берут по 1–4 ГБ: таких одновременно один. Отдельное место —
// прогону нескольких названных тест-файлов.
// Замок — flock, взятый при открытии файла, тот же, что у lockf(1): ядро снимает его, когда
// процесс умер, и старые обёртки с lockf стоят в той же очереди. В CI и вне macOS очереди нет.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const O_EXLOCK = 0x20; // флаг BSD, в fs.constants его нет
const OPEN_FLAGS = fs.constants.O_RDWR | fs.constants.O_CREAT | fs.constants.O_NONBLOCK | O_EXLOCK;
const POLL_MS = 1000;
const REPORT_MS = 60_000;
const FAST_FILES = 5;
const NICENESS = 10;
const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/u;
const DEFAULT_DIR = path.join(os.homedir(), '.cache/openqareer/queue');
// Замки, которыми пользуются сессии со старым кодом; тяжёлый прогон держит их все.
const LEGACY_LOCKS = [
  path.join(os.homedir(), '.claude/oq-heavy.lock'),
  path.join(os.homedir(), '.claude/oq-heavy-2.lock'),
  '/tmp/oq-heavy.lock',
  '/tmp/oq-tsgo.lock',
];
// Сама обёртка, а не оболочка, в тексте команды которой есть слово lockf.
const LOCKF = /^(\S*\/)?lockf\s/u;
const WRAPPER_NOISE = /^\s*(nice -n \d+\s+)?(perl -e alarm \d+; exec @ARGV or die "[^"]*"\s+)?/u;
// Помощник держит замок, пока жив процесс, который его позвал.
const HOLD = 'echo > "$1"; while kill -0 "$2" 2>/dev/null; do sleep 1; done; rm -f "$1"';
// 24.12 прогон без родителя, с удалённым тест-файлом, держал быстрое место полчаса, за ним стояла
// вся машина. Предел считается с получения места; OQ_QUEUE_LIMIT_S меняет его для долгого прогона.
const LIMIT_MS = Object.freeze({ fast: 15 * 60_000, heavy: 30 * 60_000 });
// Отдельный процесс: зависший прогон сам себя не снимет. Снимает держателя со всеми потомками
// (vitest запускает их своими группами) и выходит, как только место отдано или держатель вышел.
const WATCHDOG = `
  const { execFileSync } = require('node:child_process');
  const { readFileSync } = require('node:fs');
  const [pid, limit, file, since] = [1, 2, 3, 4].map((i) => process.argv[i]);
  const mine = () => {
    try {
      const owner = JSON.parse(readFileSync(file, 'utf8'));
      return owner.pid === Number(pid) && owner.since === Number(since);
    } catch { return false; }
  };
  const tree = () => {
    const rows = execFileSync('ps', ['-axo', 'pid=,ppid='], { encoding: 'utf8' })
      .trim().split('\\n').map((line) => line.trim().split(/ +/).map(Number));
    const found = [Number(pid)];
    for (const parent of found) for (const [child, ppid] of rows) if (ppid === parent) found.push(child);
    return found;
  };
  const kill = (pids, signal) => pids.forEach((one) => { try { process.kill(one, signal); } catch {} });
  const deadline = Date.now() + Number(limit);
  const timer = setInterval(() => {
    try { process.kill(Number(pid), 0); } catch { process.exit(0); }
    if (!mine()) process.exit(0);
    if (Date.now() < deadline) return;
    clearInterval(timer);
    const pids = tree();
    kill(pids, 'SIGTERM');
    setTimeout(() => { kill(pids, 'SIGKILL'); process.exit(0); }, 3000);
  }, Math.min(5000, Number(limit)));
`;
const sleepCell = new Int32Array(new SharedArrayBuffer(4));
const NOOP = Object.freeze({ release() {} });

export function queueDisabled(env = process.env, platform = process.platform) {
  return platform !== 'darwin' || Boolean(env.CI && env.CI !== 'false');
}

/**
 * Как запустить команду из очереди. На Windows инструменты из node_modules/.bin — это .cmd-файлы,
 * без оболочки spawn их не находит (`spawn tsc ENOENT` в сборке приложения, 22.12).
 */
export function childSpawn(command, args, platform = process.platform) {
  if (platform !== 'win32') return [command, args, { stdio: 'inherit' }];
  const quoted = args.map((arg) => (/\s/u.test(arg) ? `"${arg}"` : arg));
  return [[command, ...quoted].join(' '), [], { stdio: 'inherit', shell: true }];
}

/** Запущен ли сам инструмент, а не редактор или тест, читающий его конфиг. */
export function isCli(name) {
  return path.basename(process.argv[1] ?? '').replace(/\.m?js$/u, '') === name;
}

/** Несколько названных тест-файлов идут отдельно; каталог, весь набор и `related` — тяжёлые. */
export function vitestSlot(args) {
  const targets = args.filter((arg) => !arg.startsWith('-') && arg !== 'run');
  const named = targets.length > 0 && targets.length <= FAST_FILES;
  return named && targets.every((arg) => TEST_FILE.test(arg)) ? 'fast' : 'heavy';
}

// `--list` только перечисляет тесты, `file.spec.ts:12` — один тест из файла.
const NAMED = /\.(test|spec)\.[cm]?[jt]sx?(:\d+)*$/u;

const SWITCHES = new Set(['--run', '--coverage', '--headed', '--debug', '--ui', '-u', '--update']);

/**
 * Каталог, `related` и весь набор на Маке не запускаются: их всё равно гоняет CI, а здесь они
 * по полчаса держали очередь всех сессий (27.12, нагрузка 257). Текст отказа или null.
 */
export function wideRunRefusal(args, env = process.env, platform = process.platform) {
  if (queueDisabled(env, platform) || env.OQ_WIDE_TESTS === '1' || args.includes('--list'))
    return null;
  // `--project desktop-1440`, `-t имя`: слово после флага — его значение, а не цель.
  const isValue = (i) => /^--?[a-z][\w-]*$/iu.test(args[i - 1] ?? '') && !SWITCHES.has(args[i - 1]);
  const targets = args.filter(
    (arg, i) => !arg.startsWith('-') && arg !== 'run' && arg !== 'test' && !isValue(i),
  );
  const named = targets.length > 0 && targets.length <= FAST_FILES;
  if (named && targets.every((arg) => NAMED.test(arg))) return null;
  return (
    `Широкий прогон тестов на этом Маке выключен: его делает CI. Назовите до ${FAST_FILES} файлов ` +
    'целиком (server/a.test.ts, e2e/b.spec.ts); остальное проверит PR. ' +
    'Для разбора падения, которое иначе не повторить: OQ_WIDE_TESTS=1.'
  );
}

/** Для конфигов: отказ печатается и прогон не начинается. */
export function refuseWideRun(args) {
  const refusal = wideRunRefusal(args);
  if (!refusal) return;
  console.error(refusal);
  process.exit(2);
}

export function lockPaths(slot, { dir, legacy, ancestors }) {
  const own = path.join(dir, `${slot}.lock`);
  // Старый замок уже держит родитель: ждать под ним остальные старые значит ждать друг друга вечно.
  const wrapped = ancestors.some((c) => LOCKF.test(c) && legacy.some((file) => c.includes(file)));
  // Быстрый прогон под обёрткой уже занял машину: ожидая ещё и быстрое место, он держит всех.
  if (slot !== 'heavy') return wrapped ? [] : [own];
  // Старые замки первыми: в очереди к ним стоят и старые обёртки.
  return wrapped ? [own] : [...legacy.filter((file) => fs.existsSync(path.dirname(file))), own];
}

function processTable() {
  const out = execFileSync('ps', ['-axo', 'pid=,ppid=,command='], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  const rows = out.split('\n').map((line) => /^\s*(\d+)\s+(\d+)\s+(.*)$/u.exec(line));
  return new Map(rows.filter(Boolean).map((m) => [Number(m[1]), [Number(m[2]), m[3]]]));
}

function ancestorCommands() {
  const table = processTable();
  const commands = [];
  for (let pid = process.ppid; pid > 1 && table.has(pid); pid = table.get(pid)[0])
    commands.push(table.get(pid)[1]);
  return commands;
}

/** Все замки сразу или ни одного: держать часть и ждать остальные нельзя. */
function tryLock(files) {
  const held = [];
  for (const file of files) {
    try {
      held.push(fs.openSync(file, OPEN_FLAGS, 0o644));
    } catch (error) {
      held.forEach((fd) => fs.closeSync(fd));
      if (error.code !== 'EAGAIN') throw error;
      return { busy: file };
    }
  }
  return { held };
}

function isAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
}

function readHolder(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null; // файла нет или он пишется прямо сейчас
  }
}

function limitFor(slot, env, limitMs) {
  return limitMs ?? (env.OQ_QUEUE_LIMIT_S ? Number(env.OQ_QUEUE_LIMIT_S) * 1000 : LIMIT_MS[slot]);
}

function watchHolder(owner, holderFile, limit) {
  const args = ['-e', WATCHDOG, String(owner.pid), String(limit), holderFile, String(owner.since)];
  const watchdog = spawn(process.execPath, args, { detached: true, stdio: 'ignore', env: {} });
  watchdog.on('error', () => {}); // без сторожа прогон идёт как раньше
  watchdog.unref();
}

/** Кто держит занятый замок: прогон этой очереди или старая обёртка lockf. */
function describeHolder(slot, busy, dir) {
  const owner = readHolder(path.join(dir, `${slot}.holder.json`));
  if (owner && isAlive(owner.pid)) {
    const minutes = Math.floor((Date.now() - owner.since) / 60_000);
    return `pid ${owner.pid} (${owner.copy}): ${owner.label}, ${minutes} мин`;
  }
  // Ждущий lockf детей не имеет: держит тот, кто уже запустил команду.
  const table = [...processTable()];
  const parents = new Set(table.map(([, [ppid]]) => ppid));
  const wrapper = table.find(
    ([pid, [, command]]) => parents.has(pid) && LOCKF.test(command) && command.includes(busy),
  );
  if (!wrapper) return busy;
  const inside = wrapper[1][1].split(busy)[1].replace(WRAPPER_NOISE, '');
  return `pid ${wrapper[0]}: ${inside.slice(0, 160)}`;
}

/**
 * Опрос всегда проигрывает тем, кто ждёт замок в ядре (там очередь по порядку прихода), поэтому
 * встаём в ту же очередь: помощник lockf берёт замок в свой черёд.
 */
function queueUp(file, dir) {
  const flag = path.join(dir, `turn-${process.pid}-${Date.now()}`);
  const args = ['-k', file, 'sh', '-c', HOLD, 'sh', flag, String(process.pid)];
  const helper = spawn('lockf', args, { detached: true, stdio: 'ignore' });
  helper.on('error', () => {}); // без помощника остаётся опрос
  helper.unref();
  const drop = () => {
    try {
      if (helper.pid) process.kill(-helper.pid, 'SIGKILL');
    } catch {
      // уже вышел
    }
    fs.rmSync(flag, { force: true });
  };
  return { file, ready: () => fs.existsSync(flag), drop };
}

function waitForLock(slot, files, { dir, env, log, waitMs, pollMs = POLL_MS }) {
  const limit = waitMs ?? (env.OQ_QUEUE_WAIT_S ? Number(env.OQ_QUEUE_WAIT_S) * 1000 : Infinity);
  const started = Date.now();
  let reported = -Infinity;
  let turn = null;
  for (;;) {
    const mine = turn?.ready() ? turn.file : null;
    const attempt = tryLock(files.filter((file) => file !== mine));
    if (attempt.held) {
      if (!mine) turn?.drop();
      return () => {
        attempt.held.forEach((fd) => fs.closeSync(fd));
        if (mine) turn.drop();
      };
    }
    const waited = Date.now() - started;
    if (waited >= limit) {
      turn?.drop();
      const who = describeHolder(slot, attempt.busy, dir);
      log(`очередь: место «${slot}» занято, не жду дольше ${Math.round(limit / 1000)} с: ${who}`);
      return null;
    }
    // Черёд подошёл, а занят другой замок: отпустить и ждать его, не держа ничего.
    if (!turn || mine) {
      turn?.drop();
      turn = queueUp(attempt.busy, dir);
    }
    if (waited - reported >= REPORT_MS) {
      reported = waited;
      const who = describeHolder(slot, attempt.busy, dir);
      log(`очередь: жду место «${slot}» ${Math.floor(waited / 60_000)} мин, держит ${who}`);
    }
    Atomics.wait(sleepCell, 0, 0, pollMs);
  }
}

/**
 * Берёт место синхронно (конфиги инструментов читаются без await). Дочерние процессы видят
 * OQ_QUEUE_HELD и заново не ждут. Возвращает {release} или null, если вышло время ожидания.
 */
export function acquireSlot(slot, options = {}) {
  const env = options.env ?? process.env;
  const outer = env.OQ_QUEUE_HELD;
  if (queueDisabled(env, options.platform) || outer === 'heavy' || outer === slot) return NOOP;
  const dir = options.dir ?? (env.OQ_QUEUE_DIR || DEFAULT_DIR);
  const log = options.log ?? ((line) => console.error(line));
  fs.mkdirSync(dir, { recursive: true });
  const legacy = options.legacy ?? LEGACY_LOCKS;
  const files = lockPaths(slot, { dir, legacy, ancestors: ancestorCommands() });
  if (files.length === 0) return NOOP;
  const unlock = waitForLock(slot, files, { ...options, dir, env, log });
  if (!unlock) return null;
  const holderFile = path.join(dir, `${slot}.holder.json`);
  const label =
    options.label ??
    process.argv
      .slice(1)
      .map((a) => path.basename(a))
      .join(' ');
  const owner = { pid: process.pid, copy: path.basename(process.cwd()), since: Date.now() };
  fs.writeFileSync(holderFile, JSON.stringify({ ...owner, label: label.slice(0, 120) }));
  watchHolder(owner, holderFile, limitFor(slot, env, options.limitMs));
  env.OQ_QUEUE_HELD = slot;
  if (os.getPriority() < NICENESS) os.setPriority(NICENESS);
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    if (readHolder(holderFile)?.pid === process.pid) fs.rmSync(holderFile, { force: true });
    unlock();
    if (outer === undefined) delete env.OQ_QUEUE_HELD;
    else env.OQ_QUEUE_HELD = outer;
  };
  process.once('exit', release);
  return { release };
}

/** Для запуска из команд и конфигов: не дождался — выход 75, вызывающий решает, пропустить ли. */
export function enterQueue(slot, options) {
  return acquireSlot(slot, options) ?? process.exit(75);
}
