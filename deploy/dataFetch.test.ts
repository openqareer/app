import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const SCRIPT = new URL('./openqareer-fetch-data', import.meta.url).pathname;
const isLinux = process.platform === 'linux';
const dirs: string[] = [];

function tmp(): string {
  const dir = mkdtempSync(join(tmpdir(), 'openqareer-fetch-'));
  dirs.push(dir);
  return dir;
}

function git(cwd: string, ...args: string[]): void {
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd });
}

/** «Закрытый» репозиторий данных: локальный каталог с одним коммитом. */
function dataRemote(withSeed: boolean): string {
  const dir = tmp();
  git(dir, 'init', '-q', '-b', 'main');
  mkdirSync(join(dir, 'company-directory', 'hirehi'), { recursive: true });
  writeFileSync(join(dir, 'company-directory', 'hirehi', 'a.ndjson'), '{"companyKey":"z"}\n');
  if (withSeed) {
    writeFileSync(
      join(dir, 'company-directory', 'companyDirectorySeed.json'),
      '[{"companyKey":"a","companyName":"A"}]',
    );
  }
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'data');
  return dir;
}

function run(remote: string, dest: string, key: string) {
  return spawnSync('bash', [SCRIPT], {
    encoding: 'utf8',
    env: {
      ...process.env,
      OPENQAREER_DATA_KEY: key,
      OPENQAREER_DATA_DIR: dest,
      OPENQAREER_DATA_REPO: `file://${remote}`,
    },
  });
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe.runIf(isLinux)(
  'openqareer-fetch-data: данные для сервера из закрытого репозитория',
  () => {
    it('клонирует копию без истории и заменяет прежнюю целиком', () => {
      const key = join(tmp(), 'key');
      writeFileSync(key, 'not-a-real-key');
      const dest = join(tmp(), 'data-repo');
      mkdirSync(dest);
      writeFileSync(join(dest, 'stale.txt'), 'old');
      const result = run(dataRemote(true), dest, key);
      expect(result.status).toBe(0);
      expect(result.stdout).toMatch(/companies=1 shards=1/u);
      expect(existsSync(join(dest, 'stale.txt'))).toBe(false);
      expect(
        readFileSync(join(dest, 'company-directory', 'companyDirectorySeed.json'), 'utf8'),
      ).toContain('"a"');
      expect(existsSync(`${dest}.old.${process.pid}`)).toBe(false);
    });

    it('без ключа — код 3 и ничего не трогает', () => {
      const dest = join(tmp(), 'data-repo');
      mkdirSync(dest);
      writeFileSync(join(dest, 'keep.txt'), 'old');
      expect(run(dataRemote(true), dest, join(tmp(), 'missing')).status).toBe(3);
      expect(existsSync(join(dest, 'keep.txt'))).toBe(true);
    });

    it('копия без seed-файла не заменяет прежнюю — код 4', () => {
      const key = join(tmp(), 'key');
      writeFileSync(key, 'k');
      const dest = join(tmp(), 'data-repo');
      mkdirSync(dest);
      writeFileSync(join(dest, 'keep.txt'), 'old');
      expect(run(dataRemote(false), dest, key).status).toBe(4);
      expect(existsSync(join(dest, 'keep.txt'))).toBe(true);
    });
  },
);

describe('выкатка: данные подтягиваются, но сбой не останавливает её', () => {
  const activate = readFileSync(new URL('./openqareer-activate', import.meta.url), 'utf8');
  it('openqareer-activate зовёт openqareer-fetch-data с предупреждением вместо отказа', () => {
    expect(activate).toMatch(/"\$fetch_data" \|\| printf 'openqareer-activate: warning/u);
    expect(activate.indexOf('fetch_data=')).toBeLessThan(
      activate.indexOf('start_slot "$next_port"'),
    );
  });
});
