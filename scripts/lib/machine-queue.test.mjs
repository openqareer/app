import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  acquireSlot,
  childSpawn,
  lockPaths,
  queueDisabled,
  vitestSlot,
  wideRunRefusal,
} from './machine-queue.mjs';

let dir;
let children;
beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oq-queue-'));
  children = [];
});
afterEach(async () => {
  await Promise.all(children.map(stop));
  fs.rmSync(dir, { recursive: true, force: true });
});

const legacy = () => [path.join(dir, 'old-a.lock'), path.join(dir, 'old-b.lock')];
const own = (slot) => path.join(dir, `${slot}.lock`);

// Своя группа процессов: lockf передаёт замок дочернему, снимать надо обоих.
function holder(command, args) {
  const child = spawn(command, args, { detached: true, stdio: ['ignore', 'pipe', 'inherit'] });
  children.push(child);
  return new Promise((resolve) => child.stdout.once('data', () => resolve(child)));
}

function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null) return undefined;
  const closed = new Promise((resolve) => child.once('close', resolve));
  try {
    process.kill(-child.pid, 'SIGKILL');
  } catch {
    // группа уже вышла, событие close ещё не разобрано
  }
  return closed;
}

function queueHolder(slot, extra = {}, before = '') {
  const module = JSON.stringify(path.resolve('scripts/lib/machine-queue.mjs'));
  const options = JSON.stringify({ dir, legacy: legacy(), env: {}, ...extra });
  const code = `import { spawn } from 'node:child_process';
    import { acquireSlot } from ${module};
    ${before}
    acquireSlot(${JSON.stringify(slot)}, ${options});
    console.log('held');
    setInterval(() => {}, 1000);`;
  return holder(process.execPath, ['--input-type=module', '-e', code]);
}

const take = (slot, extra = {}) => {
  const lines = [];
  const options = { dir, legacy: legacy(), env: {}, pollMs: 20, waitMs: 300, ...extra };
  return { lock: acquireSlot(slot, { ...options, log: (line) => lines.push(line) }), lines };
};

// Зомби для kill(pid, 0) жив, поэтому состояние берётся из ps.
const alive = (pid) => {
  const state = spawnSync('ps', ['-o', 'stat=', '-p', String(pid)])
    .stdout.toString()
    .trim();
  return state !== '' && !state.startsWith('Z');
};

const freeForLockf = (file) =>
  spawnSync('lockf', ['-k', '-s', '-t', '1', file, 'true']).status === 0;

describe('выбор места для vitest', () => {
  const six = ['a', 'b', 'c', 'd', 'e', 'f'].map((n) => `${n}.test.ts`);
  it.each([
    [['run', 'server/a.test.ts'], 'fast'],
    [['run', ...six.slice(0, 5), '--maxWorkers=1'], 'fast'],
    [['run', ...six], 'heavy'],
    [['run', 'server/vacancies'], 'heavy'],
    [['run'], 'heavy'],
    [['related', 'server/a.ts', '--run'], 'heavy'],
  ])('%j → %s', (args, slot) => expect(vitestSlot(args)).toBe(slot));
});

describe('широкий прогон тестов на Маке не запускается: его делает CI', () => {
  const refusal = (args, env = {}, platform = 'darwin') => wideRunRefusal(args, env, platform);

  it.each([
    [['run']],
    [['run', 'server/vacancies']],
    [['related', 'server/a.ts', '--run']],
    [['--run', 'server/vacancies']],
    [['test']],
    [['test', 'e2e/b640/']],
  ])('%j — отказ с подсказкой', (args) => {
    expect(refusal(args)).toContain('CI');
  });

  it.each([
    [['run', 'server/a.test.ts']],
    [['test', 'e2e/a.spec.ts', 'e2e/b.spec.ts:12', '--project=desktop-1440']],
    [['test', '--list']],
    [['run', 'server/a.test.ts', '-t', 'имя теста']],
    [['test', 'e2e/a.spec.ts', '--project', 'mobile-390']],
  ])('%j — можно', (args) => expect(refusal(args)).toBeNull());

  it('в CI, вне macOS и с явным разрешением отказа нет', () => {
    expect(refusal(['run'], { CI: 'true' })).toBeNull();
    expect(refusal(['run'], {}, 'linux')).toBeNull();
    expect(refusal(['run'], { OQ_WIDE_TESTS: '1' })).toBeNull();
  });
});

describe('какие замки берутся', () => {
  const paths = (slot, ancestors = []) => lockPaths(slot, { dir, legacy: legacy(), ancestors });

  it('тяжёлое место берёт свой замок и все старые', () => {
    expect(paths('heavy')).toEqual([...legacy(), own('heavy')]);
  });

  it('под старой обёрткой lockf берёт только свой: её замок уже держит родитель', () => {
    const wrapper = `lockf -k ${legacy()[1]} nice -n 10 npm run typecheck`;
    expect(paths('heavy', [wrapper])).toEqual([own('heavy')]);
  });

  it('оболочка, упомянувшая lockf в тексте команды, обёрткой не считается', () => {
    const shell = `/bin/zsh -c grep lockf ${legacy()[0]}; npm run typecheck`;
    expect(paths('heavy', [shell])).toEqual([...legacy(), own('heavy')]);
  });

  it('быстрое место старые замки не трогает', () => {
    expect(paths('fast')).toEqual([own('fast')]);
  });

  it('под старой обёрткой быстрый прогон замков не берёт: машину уже держит обёртка', () => {
    const wrapper = `lockf -k ${legacy()[0]} nice -n 10 perl -e x npx vitest run a.test.ts`;
    expect(paths('fast', [wrapper])).toEqual([]);
  });

  it('в CI и вне macOS очереди нет', () => {
    expect(queueDisabled({ CI: 'true' }, 'darwin')).toBe(true);
    expect(queueDisabled({}, 'linux')).toBe(true);
    expect(queueDisabled({ CI: 'false' }, 'darwin')).toBe(false);
  });
});

describe.runIf(process.platform === 'darwin')('замок ядра', () => {
  it('второй тяжёлый прогон ждёт первого и называет, кто держит', async () => {
    const first = await queueHolder('heavy');
    const { lock, lines } = take('heavy');
    expect(lock).toBeNull();
    expect(lines[0]).toContain(`pid ${first.pid}`);
    await stop(first);
    const after = take('heavy').lock;
    expect(after).not.toBeNull();
    after.release();
  });

  it('пока старый lockf держит свой замок, очередь ждёт и называет обёртку', async () => {
    await holder('lockf', ['-k', legacy()[1], 'sh', '-c', 'echo held; exec sleep 60']);
    const { lock, lines } = take('heavy');
    expect(lock).toBeNull();
    expect(lines[0]).toContain('echo held; exec sleep 60');
  });

  it('ждёт в очереди ядра: пришедший позже lockf не проходит вперёд', async () => {
    await holder('lockf', ['-k', legacy()[0], 'sh', '-c', 'echo held; exec sleep 2']);
    const late = ['-c', 'sleep 1; exec lockf -k "$0" sleep 30', legacy()[0]];
    children.push(spawn('sh', late, { detached: true, stdio: 'ignore' }));
    const { lock } = take('heavy', { waitMs: 8000, pollMs: 100 });
    expect(lock).not.toBeNull();
    lock.release();
  });

  it('дождавшись своей очереди, отдаёт замок вместе с release', async () => {
    await holder('lockf', ['-k', legacy()[0], 'sh', '-c', 'echo held; exec sleep 1']);
    const { lock } = take('heavy', { waitMs: 8000, pollMs: 100 });
    expect(legacy().map(freeForLockf)).toEqual([false, false]);
    lock.release();
    expect(legacy().map(freeForLockf)).toEqual([true, true]);
  });

  it('пока идёт прогон из очереди, старый lockf не проходит', () => {
    const { lock } = take('heavy');
    expect(legacy().map(freeForLockf)).toEqual([false, false]);
    lock.release();
    expect(legacy().map(freeForLockf)).toEqual([true, true]);
  });

  it('зависший прогон снимается по пределу времени вместе с потомками, замок свободен', async () => {
    const pidFile = path.join(dir, 'child.pid');
    const before = `const child = spawn('sleep', ['60'], { detached: true, stdio: 'ignore' });
      (await import('node:fs')).writeFileSync(${JSON.stringify(pidFile)}, String(child.pid));`;
    const stuck = await queueHolder('fast', { limitMs: 1000 }, before);
    const { lock } = take('fast', { waitMs: 15_000 });
    expect(lock).not.toBeNull();
    lock.release();
    expect(alive(stuck.pid)).toBe(false);
    expect(alive(Number(fs.readFileSync(pidFile, 'utf8')))).toBe(false);
  });

  it('сторож не трогает прогон, который уже отдал место', async () => {
    const { lock } = take('fast', { limitMs: 1000 });
    lock.release();
    await new Promise((resolve) => setTimeout(resolve, 2500));
    expect(alive(process.pid)).toBe(true);
  });

  it('вложенный прогон не ждёт сам себя', () => {
    const env = {};
    const outer = take('heavy', { env });
    expect(env.OQ_QUEUE_HELD).toBe('heavy');
    expect(take('heavy', { env, waitMs: 0 }).lock).not.toBeNull();
    outer.lock.release();
    expect(env.OQ_QUEUE_HELD).toBeUndefined();
  });

  it('queued.mjs отдаёт код команды', () => {
    const env = { ...process.env, CI: '', OQ_QUEUE_HELD: '', OQ_QUEUE_DIR: dir };
    const args = ['scripts/queued.mjs', 'fast', process.execPath, '-e', 'process.exit(3)'];
    expect(spawnSync(process.execPath, args, { env }).status).toBe(3);
  });
});

describe('что стоит в очереди', () => {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

  it.each(['typecheck', 'typecheck:tsc', 'build', 'tauri:build'])('npm run %s', (name) => {
    expect(pkg.scripts[name]).toMatch(/^node scripts\/queued\.mjs heavy /u);
  });

  const typedEslint = (env) => {
    const code = `import('./eslint.config.mjs').then((c) => console.log(
      c.default.some((block) => block.languageOptions?.parserOptions?.projectService)))`;
    const out = spawnSync(process.execPath, ['-e', code], { env: { ...process.env, ...env } });
    return out.stdout.toString().trim();
  };

  it('локально ESLint идёт без правил по типам, в CI с ними', () => {
    expect(typedEslint({ CI: '', OQ_LINT_TYPES: '' })).toBe('false');
    expect(typedEslint({ CI: 'true', OQ_LINT_TYPES: '' })).toBe('true');
    expect(typedEslint({ CI: '', OQ_LINT_TYPES: '1' })).toBe('true');
  });
});

describe('childSpawn', () => {
  it('на Windows идёт через оболочку: tsc там — это tsc.cmd', () => {
    expect(childSpawn('tsc', ['--noEmit', '-p', 'a b.json'], 'win32')).toEqual([
      'tsc --noEmit -p "a b.json"',
      [],
      { stdio: 'inherit', shell: true },
    ]);
  });

  it('на macOS и Linux запускает саму команду без оболочки', () => {
    expect(childSpawn('tsc', ['--noEmit'], 'darwin')).toEqual([
      'tsc',
      ['--noEmit'],
      { stdio: 'inherit' },
    ]);
  });
});
