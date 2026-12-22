import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';

// B902: копия users не оставляет на сервере архив и не упирается в место на диске.
const SCRIPT = new URL('./openqareer-db-backup', import.meta.url).pathname;
const LIB = new URL('.', import.meta.url).pathname;
const SCRIPT_TEXT = readFileSync(SCRIPT, 'utf8');
const SIZE_FILE = 'users.last-copy-bytes';
const GIB = 1024 ** 3;
const hasZstd = spawnSync('zstd', ['--version']).status === 0;
const dirs: string[] = [];

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** Хранилище S3 — папка: rclone-заглушка читает и пишет в неё; age пропускает поток как есть. */
function stubs(root: string): string {
  const bin = join(root, 'bin');
  mkdirSync(bin);
  const files: Record<string, string> = {
    ionice: 'while [[ "$1" == -* ]]; do shift; done; exec "$@"',
    age: 'cat',
    rclone: `
remote="$FAKE_REMOTE"
sub="$1"; shift
target="\${!#}"; path="$remote/\${target#oqs3:}"
case "$sub" in
  rcat) mkdir -p "$(dirname "$path")"
        if [[ -n "\${RCLONE_STUB_TRUNCATE:-}" ]]; then head -c 100 > "$path"; else cat > "$path"; fi ;;
  cat) [[ -f "$path" ]] || exit 3; cat "$path" ;;
  lsjson) if [[ -f "$path" ]]; then printf '[{"Size":%s}]\\n' "$(wc -c < "$path" | tr -d ' ')"; else exit 3; fi ;;
  deletefile) rm -f "$path" ;;
  backend) ;;
  *) echo "stub rclone: $sub" >&2; exit 2 ;;
esac`,
  };
  for (const [name, body] of Object.entries(files)) {
    writeFileSync(join(bin, name), `#!/usr/bin/env bash\n${body}\n`);
    chmodSync(join(bin, name), 0o755);
  }
  return bin;
}

function sandbox() {
  const root = mkdtempSync(join(tmpdir(), 'openqareer-b902-'));
  dirs.push(root);
  const work = join(root, 'work');
  const remote = join(root, 'remote');
  mkdirSync(work);
  mkdirSync(remote);
  const bin = stubs(root);
  const run = (body: string, env: Record<string, string> = {}) =>
    spawnSync(
      'bash',
      [
        '-c',
        `source "${SCRIPT}"
telegram() { echo "$*" >> "${root}/tg.log"; }
web_stall_since() { echo 0; }
sleep() { command sleep 0.2; }
${body}`,
      ],
      {
        encoding: 'utf8',
        env: {
          ...process.env,
          PATH: `${bin}:${process.env.PATH}`,
          OPENQAREER_BACKUP_DIR: work,
          OPENQAREER_BACKUP_LIB: LIB,
          OPENQAREER_DATABASE_PATH: join(root, 'live.db'),
          OPENQAREER_NODE: process.execPath,
          OPENQAREER_BACKUP_BUCKET: 'bkt',
          FAKE_REMOTE: remote,
          ...env,
        },
      },
    );
  const telegramLog = () =>
    existsSync(join(root, 'tg.log')) ? readFileSync(join(root, 'tg.log'), 'utf8') : '';
  return { root, work, remote, run, telegramLog };
}

function makeCopy(path: string): Buffer {
  const db = new DatabaseSync(path);
  db.exec('CREATE TABLE candidates (id INTEGER PRIMARY KEY, name TEXT);');
  const insert = db.prepare('INSERT INTO candidates (name) VALUES (?)');
  for (let i = 0; i < 300; i += 1) insert.run(`кандидат ${i} ${'ж'.repeat(50)}`);
  db.close();
  return readFileSync(path);
}

describe.skipIf(!hasZstd)('B902: копия users потоком, без архива на диске', () => {
  it('zstd → age → tee → rclone rcat: после сверки копии нет, остаётся только её размер', () => {
    const box = sandbox();
    const copyPath = join(box.work, 'users.copy.db');
    const original = makeCopy(copyPath);
    const key = 'db/users/2026/12/openqareer-users-20261222-0230.db.zst.age';
    const run = box.run(
      `key=${key}; copy="$WORK/users.copy.db"; stream_users; echo "$sha $size $readback"`,
    );
    expect(run.status, run.stderr).toBe(0);

    const object = readFileSync(join(box.remote, 'bkt', key));
    const [sha, size, readback] = run.stdout.trim().split(' ');
    expect(sha).toBe(createHash('sha256').update(object).digest('hex'));
    expect(Number(size)).toBe(object.length);
    expect(readback).toBe('ok');
    expect(readdirSync(box.work).filter((name) => !name.startsWith('.'))).toEqual([SIZE_FILE]);
    expect(readFileSync(join(box.work, SIZE_FILE), 'utf8').trim()).toBe(String(original.length));

    // Восстановление до шифрования (age в тесте проходной): zstd -d даёт ту же базу, она целая.
    const restored = join(box.root, 'restored.db');
    const unpack = spawnSync('zstd', ['-d', '-q', '-c'], { input: object, maxBuffer: 1 << 26 });
    expect(unpack.status).toBe(0);
    expect(Buffer.compare(unpack.stdout, original)).toBe(0);
    writeFileSync(restored, unpack.stdout);
    const db = new DatabaseSync(restored, { readOnly: true });
    expect(db.prepare('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' });
    expect(db.prepare('SELECT COUNT(*) AS n FROM candidates').get()).toEqual({ n: 300 });
    db.close();
  });

  it('объект в бакете короче записанного: ошибка, объект и копия не остаются', () => {
    const box = sandbox();
    makeCopy(join(box.work, 'users.copy.db'));
    const key = 'db/users/2026/12/openqareer-users-20261222-0230.db.zst.age';
    const run = box.run(`key=${key}; copy="$WORK/users.copy.db"; stream_users`, {
      RCLONE_STUB_TRUNCATE: '1',
    });
    expect(run.status).toBe(1);
    expect(run.stdout).toMatch(/FAILED users at .*размер в бакете 100 не равен/u);
    expect(existsSync(join(box.remote, 'bkt', key))).toBe(false);
    expect(existsSync(join(box.work, 'users.copy.db'))).toBe(false);
    expect(existsSync(join(box.work, SIZE_FILE))).toBe(false);
  });
});

describe('B902: локальный архив users удаляется только после сверки с S3', () => {
  const NAME = 'openqareer-users-20261221-0230.db.zst.age';
  const REMOTE_KEY = `bkt/db/users/2026/12/${NAME}`;
  const body = Buffer.from('зашифрованный архив '.repeat(500));

  function place(box: ReturnType<typeof sandbox>, remote: Buffer | null, name = NAME) {
    writeFileSync(join(box.work, name), body);
    if (remote) {
      const path = join(box.remote, REMOTE_KEY);
      mkdirSync(join(path, '..'), { recursive: true });
      writeFileSync(path, remote);
    }
  }

  it('размер и sha256 совпали — файл удалён', () => {
    const box = sandbox();
    place(box, body);
    const run = box.run('purge_verified_archives');
    expect(run.status, run.stderr).toBe(0);
    expect(existsSync(join(box.work, NAME))).toBe(false);
    expect(existsSync(join(box.remote, REMOTE_KEY))).toBe(true);
  });

  it('объекта в S3 нет — файл остаётся, владельцу сообщение', () => {
    const box = sandbox();
    place(box, null);
    const run = box.run('purge_verified_archives');
    expect(run.status, run.stderr).toBe(0);
    expect(existsSync(join(box.work, NAME))).toBe(true);
    expect(box.telegramLog()).toContain(NAME);
  });

  it('размер другой — файл остаётся', () => {
    const box = sandbox();
    place(box, body.subarray(0, body.length - 10));
    box.run('purge_verified_archives');
    expect(existsSync(join(box.work, NAME))).toBe(true);
    expect(box.telegramLog()).toContain(NAME);
  });

  it('размер тот же, содержимое другое (код возврата и размер не доказывают целость) — файл остаётся', () => {
    const box = sandbox();
    const flipped = Buffer.from(body);
    flipped[100] ^= 0xff;
    place(box, flipped);
    box.run('purge_verified_archives');
    expect(existsSync(join(box.work, NAME))).toBe(true);
    expect(box.telegramLog()).toMatch(/sha256|контрольн/u);
  });

  it('файл с чужим именем не трогается', () => {
    const box = sandbox();
    place(box, body, 'openqareer-users-latest.db.zst.age');
    box.run('purge_verified_archives');
    expect(existsSync(join(box.work, 'openqareer-users-latest.db.zst.age'))).toBe(true);
  });
});

describe('B902: место на диске', () => {
  it('до старта: мало места — понятная ошибка с числами и без начала копии', () => {
    const box = sandbox();
    const run = box.run('preflight_users', { OPENQAREER_BACKUP_USERS_NEED: '999999999999999' });
    expect(run.status).toBe(1);
    expect(run.stdout).toMatch(/мало места под копию: свободно [\d,]+ ГБ, нужно [\d,]+ ГБ/u);
  });

  it('до старта: места хватает — проходит', () => {
    const box = sandbox();
    const run = box.run('preflight_users', { OPENQAREER_BACKUP_USERS_NEED: '1024' });
    expect(run.status, run.stderr).toBe(0);
  });

  function preflight(freeGb: number, lastCopy?: string) {
    const box = sandbox();
    if (lastCopy !== undefined) writeFileSync(join(box.work, SIZE_FILE), lastCopy);
    const run = box.run(`free_bytes() { echo ${Math.round(freeGb * GIB)}; }
preflight_users`);
    return { run, telegram: box.telegramLog() };
  }

  it('B908: прошлой копии нет — нужно 2 ГБ: на 3 ГБ копия идёт', () => {
    const { run, telegram } = preflight(3);
    expect(run.status, run.stdout).toBe(0);
    expect(telegram).toBe('');
  });

  it('B908: на 1,5 ГБ — отказ и сообщение владельцу с числами', () => {
    const { run, telegram } = preflight(1.5);
    expect(run.status).toBe(1);
    expect(telegram).toMatch(/мало места под копию: свободно 1,5 ГБ, нужно 2,0 ГБ/u);
  });

  it('B908: копия выросла — нужно вчетверо больше прошлой', () => {
    const { run, telegram } = preflight(3, `${GIB}\n`);
    expect(run.status).toBe(1);
    expect(telegram).toMatch(/нужно 4,0 ГБ/u);
    expect(preflight(5, `${GIB}\n`).run.status).toBe(0);
  });

  it('B908: маленькая прошлая копия или мусор в записи — нижняя граница 2 ГБ', () => {
    for (const record of ['304087040\n', '', 'oops\n']) {
      expect(preflight(3, record).run.status).toBe(0);
      expect(preflight(1.5, record).run.status).toBe(1);
    }
  });

  it('во время копии: свободное место ниже порога останавливает задачу (код 75)', () => {
    const box = sandbox();
    const run = box.run(
      `command sleep 30 &
watch_job $! || echo "code=$?"
echo "reason=$guard_reason"`,
      { OPENQAREER_BACKUP_DISK_FLOOR: '999999999999999' },
    );
    expect(run.stdout).toContain('code=75');
    expect(run.stdout).toMatch(/reason=.*на диске осталось/u);
  });
});

describe('B902: порядок шагов users', () => {
  it('сверка старых файлов и проверка места — до копии; копия удаляется после сверки объекта', () => {
    const fn = /run_users\(\) \{[\s\S]*?\n\}/u.exec(SCRIPT_TEXT)?.[0] ?? '';
    const at = (needle: string) => fn.indexOf(needle);
    expect(at('purge_verified_archives')).toBeGreaterThan(-1);
    expect(at('purge_verified_archives')).toBeLessThan(at('preflight_users'));
    expect(at('preflight_users')).toBeLessThan(at('copy_users'));
    expect(at('copy_users')).toBeLessThan(at('stream_users'));
    expect(fn).not.toMatch(/pack_copy|rclone copyto|-delete/u);
  });
});
