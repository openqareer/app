// B777: полная копия базы потоком, без файла на диске сервера.
//  snapshot <db> — под читающей транзакцией отдаёт в stdout tar из двух файлов: сначала файл
//                  базы, затем WAL (как cp в прежнем copy_full: пара «как после сбоя питания»;
//                  чекпойнт не пишет в базу кадры новее нашей отметки, а перенесённое есть и в WAL).
//                  Скорость чтения ограничена (OPENQAREER_BACKUP_READ_MBPS, по умолчанию 100 МБ/с),
//                  чтобы сайт не получал задержек. На ошибке выходит с кодом 1 без закрывающих блоков
//                  tar, поэтому обрезанный поток при распаковке не принимается за целый архив.
//  tee <файл>    — пропускает stdin в stdout и по концу пишет в <файл> JSON {sha256, bytes}.
// Восстановление одной командой:
//   rclone cat oqs3:<bucket>/<key> | age -d -i <ключ> | zstd -d | tar -x -C <папка>
// даёт openqareer.db и openqareer.db-wal; sqlite накатывает WAL при первом открытии.

import { createHash } from 'node:crypto';
import { closeSync, createWriteStream, fstatSync, openSync, readSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as sleep } from 'node:timers/promises';

const BLOCK = 512;
const CHUNK = 1024 * 1024;
const OCTAL_MAX = 8 ** 11 - 1;

/** Заголовок tar (GNU): размер больше 8 ГиБ пишется двоичным числом, как умеет GNU tar и bsdtar. */
export function tarHeader(name, size, mtimeSec = Math.floor(Date.now() / 1000)) {
  const header = Buffer.alloc(BLOCK);
  header.write(name, 0, 100, 'utf8');
  header.write('0000600\0', 100);
  header.write('0000000\0', 108);
  header.write('0000000\0', 116);
  if (size <= OCTAL_MAX) header.write(`${size.toString(8).padStart(11, '0')}\0`, 124);
  else {
    header[124] = 0x80;
    header.writeBigUInt64BE(BigInt(size), 128);
  }
  header.write(`${mtimeSec.toString(8).padStart(11, '0')}\0`, 136);
  header.fill(0x20, 148, 156);
  header.write('0', 156);
  header.write('ustar  \0', 257);
  let sum = 0;
  for (const byte of header) sum += byte;
  header.write(`${sum.toString(8).padStart(6, '0')}\0 `, 148);
  return header;
}

function padding(size) {
  return Buffer.alloc((BLOCK - (size % BLOCK)) % BLOCK);
}

function writeTo(stream, chunk) {
  return new Promise((resolve, reject) => {
    const fail = (error) => reject(error);
    stream.once('error', fail);
    if (stream.write(chunk)) {
      stream.off('error', fail);
      resolve();
    } else {
      stream.once('drain', () => {
        stream.off('error', fail);
        resolve();
      });
    }
  });
}

/** Отдаёт ровно size байт файла по fd, не быстрее bytesPerSec; короче ожидаемого — ошибка. */
async function pipeFile(fd, size, out, bytesPerSec) {
  const started = Date.now();
  const buffer = Buffer.allocUnsafe(CHUNK);
  let sent = 0;
  while (sent < size) {
    const want = Math.min(CHUNK, size - sent);
    const got = readSync(fd, buffer, 0, want, sent);
    if (got === 0) throw new Error(`file ended at ${sent} of ${size} bytes`);
    await writeTo(out, Buffer.from(buffer.subarray(0, got)));
    sent += got;
    const wait = (sent / bytesPerSec) * 1000 - (Date.now() - started);
    if (wait > 5) await sleep(wait);
  }
}

function openIfExists(path) {
  try {
    return openSync(path, 'r');
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

/** tar-поток базы и WAL в out под одной читающей транзакцией. Возвращает размеры. */
export async function snapshot(dbPath, out, { mbps = 100 } = {}) {
  const bytesPerSec = Math.max(1, mbps) * 1024 * 1024;
  const source = new DatabaseSync(dbPath, { readOnly: true });
  let dbFd = null;
  let walFd = null;
  try {
    source.exec('BEGIN');
    source.prepare('SELECT COUNT(*) FROM sqlite_master').get();
    dbFd = openSync(dbPath, 'r');
    const dbBytes = fstatSync(dbFd).size;
    await writeTo(out, tarHeader('openqareer.db', dbBytes));
    await pipeFile(dbFd, dbBytes, out, bytesPerSec);
    await writeTo(out, padding(dbBytes));
    // WAL читается после файла базы: к этому моменту он уже содержит всё, что чекпойнт успел перенести.
    walFd = openIfExists(`${dbPath}-wal`);
    const walBytes = walFd === null ? 0 : fstatSync(walFd).size;
    await writeTo(out, tarHeader('openqareer.db-wal', walBytes));
    if (walFd !== null) await pipeFile(walFd, walBytes, out, bytesPerSec);
    await writeTo(out, padding(walBytes));
    source.exec('COMMIT');
    await writeTo(out, Buffer.alloc(2 * BLOCK));
    return { dbBytes, walBytes };
  } finally {
    for (const fd of [dbFd, walFd]) if (fd !== null) closeSync(fd);
    try {
      source.close();
    } catch {
      // читающая транзакция закрывается вместе с соединением
    }
  }
}

/** Пропускает поток, считая sha256 и размер; итог — в файл. */
export async function teeHash(input, out, resultPath) {
  const hash = createHash('sha256');
  let bytes = 0;
  for await (const chunk of input) {
    hash.update(chunk);
    bytes += chunk.length;
    await writeTo(out, chunk);
  }
  await new Promise((resolve, reject) => {
    const file = createWriteStream(resultPath);
    file.on('error', reject).on('finish', resolve);
    file.end(`${JSON.stringify({ sha256: hash.digest('hex'), bytes })}\n`);
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [command, argument] = process.argv.slice(2);
  try {
    if (command === 'snapshot' && argument) {
      const mbps = Number(process.env.OPENQAREER_BACKUP_READ_MBPS ?? 100);
      const sizes = await snapshot(argument, process.stdout, { mbps });
      process.stderr.write(`${JSON.stringify(sizes)}\n`);
    } else if (command === 'tee' && argument) {
      await teeHash(process.stdin, process.stdout, argument);
    } else {
      throw new Error('usage: dbBackupStream.mjs snapshot <db> | tee <result.json>');
    }
  } catch (error) {
    process.stderr.write(`dbBackupStream: ${error.message}\n`);
    process.exit(1);
  }
}
