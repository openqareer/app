import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const SYNC = new URL('./openqareer-host-sync', import.meta.url).pathname;
const BOOTSTRAP = readFileSync(new URL('./bootstrap-db-backup.sh', import.meta.url), 'utf8');
const dirs: string[] = [];

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'openqareer-sync-'));
  dirs.push(root);
  const origin = join(root, 'origin');
  const marker = join(root, 'applied.log');
  mkdirSync(join(origin, 'deploy'), { recursive: true });
  const git = (...args: string[]) =>
    execFileSync('git', ['-C', origin, '-c', 'user.email=t@t', '-c', 'user.name=t', ...args]);
  git('init', '--quiet', '-b', 'main');
  const publish = (version: string, backup = 'true') => {
    const files: Record<string, string> = {
      'bootstrap-db-backup.sh': `echo ${version} >> "${marker}"`,
      'openqareer-db-backup': backup,
      'openqareer-db-restore-drill': 'true',
      'openqareer-host-sync': 'true',
      'dbBackupRotation.mjs': '',
      'dbBackupStream.mjs': '',
      'dbBackupUserData.mjs': '',
    };
    for (const [name, body] of Object.entries(files)) {
      writeFileSync(join(origin, 'deploy', name), `${body}\n`);
    }
    git('add', '.');
    git('commit', '--quiet', '-m', version);
  };
  const sync = () =>
    spawnSync('bash', [SYNC], {
      encoding: 'utf8',
      env: {
        ...process.env,
        OPENQAREER_HOST_SYNC_REPO: `file://${origin}`,
        OPENQAREER_HOST_SYNC_STATE: join(root, 'state'),
        OPENQAREER_NODE: process.execPath,
      },
    });
  const applied = () => (existsSync(marker) ? readFileSync(marker, 'utf8').trim().split('\n') : []);
  return { publish, sync, applied, git };
}

describe('B777: скрипты бэкапа на хосте ставятся из main', () => {
  it('ставит при первом запуске и после изменения deploy/, иначе ничего не делает', () => {
    const { publish, sync, applied } = fixture();
    publish('v1');
    expect(sync().status).toBe(0);
    expect(sync().status).toBe(0);
    expect(applied()).toEqual(['v1']);
    publish('v2');
    expect(sync().status).toBe(0);
    expect(applied()).toEqual(['v1', 'v2']);
  });

  it('скрипт с синтаксической ошибкой не ставится', () => {
    const { publish, sync, applied } = fixture();
    publish('v1', 'if then');
    expect(sync().status).not.toBe(0);
    expect(applied()).toEqual([]);
  });

  it('тег с именем main не подменяет ветку', () => {
    const { publish, sync, applied, git } = fixture();
    publish('tagged');
    git('tag', 'main');
    publish('branch');
    expect(sync().status).toBe(0);
    expect(applied()).toEqual(['branch']);
  });

  it('сбой install в bootstrap не проглатывается и не оставляет обрезанный файл', () => {
    const fn = /install_if_changed\(\) \{[\s\S]*?\n\}/u.exec(BOOTSTRAP)?.[0] ?? '';
    const root = mkdtempSync(join(tmpdir(), 'openqareer-install-'));
    dirs.push(root);
    writeFileSync(join(root, 'new'), 'new');
    writeFileSync(join(root, 'target'), 'old');
    const program = `set -Eeuo pipefail
${fn}
install() { printf 'trunc' > "\${@: -1}"; return 1; }
install_if_changed "${root}/new" "${root}/target" 0644 || true
echo continued`;
    const run = spawnSync('bash', ['-c', program], { encoding: 'utf8' });
    expect(run.status).not.toBe(0);
    expect(run.stdout).not.toContain('continued');
    expect(readFileSync(join(root, 'target'), 'utf8')).toBe('old');
  });

  it('источник — main репозитория, не файлы релиза, которые пишет пользователь выкатки', () => {
    const script = readFileSync(SYNC, 'utf8');
    expect(script).toContain('https://github.com/openqareer/app.git');
    expect(script).not.toContain('/srv/openqareer');
  });

  it('bootstrap ставит и саму синхронизацию с таймером', () => {
    expect(BOOTSTRAP).toContain('/usr/local/sbin/openqareer-host-sync');
    expect(BOOTSTRAP).toContain('systemctl enable --now openqareer-host-sync.timer');
  });
});
