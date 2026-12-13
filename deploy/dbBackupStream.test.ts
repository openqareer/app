import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, describe, expect, it } from 'vitest';
import { tarHeader } from './dbBackupStream.mjs';

const STREAM = new URL('./dbBackupStream.mjs', import.meta.url).pathname;
const SCRIPT = readFileSync(new URL('./openqareer-db-backup', import.meta.url), 'utf8');
const DRILL = readFileSync(new URL('./openqareer-db-restore-drill', import.meta.url), 'utf8');
const dirs: string[] = [];

function workdir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'openqareer-stream-'));
  dirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** База в режиме WAL с непустым -wal: автосброс выключен, соединение держит файлы живыми. */
function liveDatabase(dir: string): { path: string; db: DatabaseSync } {
  const path = join(dir, 'live.db');
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0;');
  db.exec('CREATE TABLE t (id INTEGER PRIMARY KEY, body TEXT)');
  const insert = db.prepare('INSERT INTO t (body) VALUES (?)');
  for (let i = 0; i < 200; i += 1) insert.run(`row ${i} ${'x'.repeat(400)}`);
  db.exec('PRAGMA wal_checkpoint(FULL)');
  for (let i = 200; i < 300; i += 1) insert.run(`row ${i} ${'y'.repeat(400)}`);
  return { path, db };
}

function snapshotTo(path: string, file: string, env: Record<string, string> = {}) {
  const out = execFileSync(
    'sh',
    ['-c', `"$0" "$1" snapshot "$2" > "$3"`, process.execPath, STREAM, path, file],
    {
      env: { ...process.env, ...env },
      encoding: 'utf8',
    },
  );
  return out;
}

describe('B777: потоковая полная копия', () => {
  it('tar из базы и WAL распаковывается в согласованную базу с теми же строками', () => {
    const dir = workdir();
    const { path, db } = liveDatabase(dir);
    expect(existsSync(`${path}-wal`)).toBe(true);
    const tarFile = join(dir, 'stream.tar');
    snapshotTo(path, tarFile);
    const restoreDir = join(dir, 'restored');
    mkdirSync(restoreDir);
    execFileSync('tar', ['-xf', tarFile, '-C', restoreDir]);
    db.close();

    const restored = new DatabaseSync(join(restoreDir, 'openqareer.db'));
    expect(restored.prepare('PRAGMA quick_check').all()).toEqual([{ quick_check: 'ok' }]);
    expect(restored.prepare('SELECT COUNT(*) AS n FROM t').get()).toEqual({ n: 300 });
    restored.close();
  });

  it('база без WAL-файла тоже копируется', () => {
    const dir = workdir();
    const path = join(dir, 'plain.db');
    const db = new DatabaseSync(path);
    db.exec('CREATE TABLE t (id INTEGER); INSERT INTO t VALUES (1);');
    db.close();
    const tarFile = join(dir, 'stream.tar');
    snapshotTo(path, tarFile);
    const names = execFileSync('tar', ['-tf', tarFile], { encoding: 'utf8' }).trim().split('\n');
    expect(names).toEqual(['openqareer.db', 'openqareer.db-wal']);
  });

  it('скорость чтения ограничена', () => {
    const dir = workdir();
    const path = join(dir, 'big.db');
    const db = new DatabaseSync(path);
    db.exec('CREATE TABLE t (b BLOB)');
    const insert = db.prepare('INSERT INTO t VALUES (?)');
    for (let i = 0; i < 8; i += 1) insert.run(Buffer.alloc(512 * 1024, i));
    db.close();
    const started = Date.now();
    snapshotTo(path, join(dir, 's.tar'), { OPENQAREER_BACKUP_READ_MBPS: '2' });
    // ~4 МБ при 2 МБ/с: не меньше полутора секунд.
    expect(Date.now() - started).toBeGreaterThan(1500);
  });

  it('несуществующая база — ошибка и код 1, закрывающих блоков нет', () => {
    const dir = workdir();
    const result = spawnSync(process.execPath, [STREAM, 'snapshot', join(dir, 'missing.db')], {
      encoding: 'buffer',
    });
    expect(result.status).toBe(1);
    expect(result.stdout.length).toBe(0);
  });

  it('tee передаёт поток без изменений и пишет sha256 и размер', () => {
    const dir = workdir();
    const input = Buffer.from('openqareer'.repeat(50_000));
    const result = join(dir, 'sum.json');
    const output = spawnSync(process.execPath, [STREAM, 'tee', result], {
      input,
      maxBuffer: 1 << 24,
    });
    expect(output.status).toBe(0);
    expect(output.stdout.equals(input)).toBe(true);
    expect(JSON.parse(readFileSync(result, 'utf8'))).toEqual({
      sha256: createHash('sha256').update(input).digest('hex'),
      bytes: input.length,
    });
  });

  it('заголовок tar: размер больше 8 ГиБ — двоичным числом, контрольная сумма сходится', () => {
    const size = 52 * 1024 ** 3;
    const header = tarHeader('openqareer.db', size, 0);
    expect(header[124]).toBe(0x80);
    expect(Number(header.readBigUInt64BE(128))).toBe(size);
    const stored = parseInt(header.subarray(148, 154).toString(), 8);
    const bare = Buffer.from(header);
    bare.fill(0x20, 148, 156);
    expect([...bare].reduce((a, b) => a + b, 0)).toBe(stored);
  });

  it('заголовок большого размера читается tar (файл-пустышка с таким размером)', () => {
    const dir = workdir();
    const size = 9 * 1024 ** 3;
    const header = tarHeader('big.bin', size, 0);
    const tarFile = join(dir, 'big.tar');
    writeFileSync(tarFile, header);
    execFileSync('truncate', ['-s', String(512 + size + 1024), tarFile]);
    const listing = execFileSync('tar', ['-tvf', tarFile], { encoding: 'utf8' });
    expect(listing).toContain('big.bin');
    expect(listing).toContain(String(size));
  });
});

describe('B777: сценарий openqareer-db-backup для полной копии', () => {
  it('не кладёт копию на диск сервера: поток в rclone rcat', () => {
    expect(SCRIPT).toMatch(/rclone rcat/u);
    expect(SCRIPT).toMatch(/dbBackupStream\.mjs" snapshot/u);
    expect(SCRIPT).not.toMatch(/cp --sparse/u);
    expect(SCRIPT).not.toMatch(/copy_full/u);
  });

  it('при ошибке потока удаляет недозагруженный ключ, манифест пишет только после успеха', () => {
    expect(SCRIPT).toMatch(/rclone deletefile "oqs3:\$BUCKET\/\$key"/u);
    expect(SCRIPT.indexOf('stream_full\n')).toBeLessThan(SCRIPT.lastIndexOf('manifest '));
  });

  it('сторож: WAL для полной копии шире, чем для данных, и задержки сайта проверяются по-прежнему', () => {
    expect(SCRIPT).toMatch(/WAL_MAX_FULL/u);
    expect(SCRIPT).toMatch(/STALL_MAX_MS/u);
  });

  it('после загрузки: сверка sha256 из S3 и quick_check живой базы только на чтение под ionice idle, оба результата в манифесте', () => {
    expect(SCRIPT).toMatch(/readback_full\(\)[\s\S]*rclone cat[\s\S]*sha256sum/u);
    expect(SCRIPT).toMatch(
      /nice -n 19 ionice -c3 "\$NODE" -e '[\s\S]*readOnly: true[\s\S]*PRAGMA quick_check/u,
    );
    expect(SCRIPT).toMatch(/"readback":"%s","sourceCheck":"%s"/u);
  });

  it('drill full verify: расшифровка и zstd -t потоком без диска', () => {
    expect(DRILL).toMatch(/MODE" == verify/u);
    expect(DRILL).toMatch(/age -d[\s\S]*zstd -d -q \|\s*\n\s*tar -t/u);
  });

  it('проверка целостности полной копии — в сценарии восстановления, quick_check', () => {
    expect(DRILL).toMatch(/tar -x/u);
    expect(DRILL).toMatch(/quick_check/u);
    expect(DRILL).toMatch(/OPENQAREER_DRILL_DIR/u);
  });
});
