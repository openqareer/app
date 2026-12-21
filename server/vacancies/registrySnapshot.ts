import { createHash } from 'node:crypto';
import { closeSync, openSync, readFileSync, renameSync, writeSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { RegisteredVacancySource } from './defaultVacancySources';
import type { DirectoryCompany } from './companyDirectorySources';
import { type CompanyRow, companyToRow, rowToCompany } from './directorySlim';

/**
 * B901 (прод 21.12): старт слота веба шёл 74–143 с и на 12:21 перешёл 180 с. Почти всё время ушло на
 * чтение реестра площадок из базы: справочник компаний (15 с), пути paylocity/join (9 с), новые
 * провайдеры (19 с, лимит растёт на 2000 досок в сутки). Обслуживание кладёт рядом с базой снимок
 * ТОЛЬКО прочитанного из базы (компании и админские источники). Постоянная часть реестра
 * (`DEFAULT_VACANCY_SOURCES`) и план каналов считаются из кода того выпуска, который стартует: убранный
 * или изменённый источник кода виден сразу. Отпечаток читающего кода и окружения при несовпадении
 * отбрасывает снимок.
 */
export const REGISTRY_SNAPSHOT_MAX_AGE_MS = 36 * 3_600_000;
/** Обслуживание перезапускается каждые 20–60 мин от выкаток; снимок моложе двух часов берёт и оно. */
export const MAINTENANCE_SNAPSHOT_MAX_AGE_MS = 2 * 3_600_000;
const FORMAT = 5;

export interface RegistryInputs {
  readonly companies: readonly DirectoryCompany[];
  readonly adminSources: readonly RegisteredVacancySource[];
}

export type SnapshotRead =
  | { readonly ok: true; readonly inputs: RegistryInputs; readonly ageMs: number }
  | { readonly ok: false; readonly reason: string };

/** Отпечаток: исходный текст читающих функций и значения окружения, от которых зависит выборка. */
export function registryFingerprint(
  readers: readonly string[],
  environment: Readonly<Record<string, string | undefined>>,
): string {
  return createHash('sha256')
    .update(JSON.stringify({ readers, environment }))
    .digest('hex')
    .slice(0, 16);
}

export function registrySnapshotPath(databasePath: string): string {
  return `${databasePath}.registry.json`;
}

const WRITE_BATCH_LINES = 2_000;

/**
 * Файл: первая строка — шапка JSON, дальше блоки `[4 байта длины][gzip из 2 000 строк-массивов компаний]`.
 * Компании урезаны до того, что читает планировщик (`companyToRow`); на проде 425 тыс. компаний:
 * объектами 110 МБ, массивами 59 МБ, сжатыми блоками во много раз меньше. Целиком в одну строку в памяти
 * ничего не собирается: ни при записи, ни при чтении.
 */
export function writeRegistrySnapshot(
  path: string,
  inputs: RegistryInputs,
  fingerprint: string,
  nowMs: number,
): void {
  const temporary = `${path}.${process.pid}.tmp`;
  const fd = openSync(temporary, 'w');
  try {
    const header = {
      format: FORMAT,
      writtenAtMs: nowMs,
      fingerprint,
      count: inputs.companies.length,
      adminSources: inputs.adminSources,
    };
    writeSync(fd, `${JSON.stringify(header)}\n`);
    for (let from = 0; from < inputs.companies.length; from += WRITE_BATCH_LINES) {
      const lines = inputs.companies
        .slice(from, from + WRITE_BATCH_LINES)
        .map((company) => JSON.stringify(companyToRow(company)));
      const block = gzipSync(Buffer.from(lines.join('\n'), 'utf8'));
      const length = Buffer.alloc(4);
      length.writeUInt32BE(block.length);
      writeSync(fd, length);
      writeSync(fd, block);
    }
  } finally {
    closeSync(fd);
  }
  renameSync(temporary, path);
}

/** Шапка и строки компаний из файла; блоки распаковываются по одному. */
function readParts(path: string): { header: Header; rows: Iterable<string> } {
  const file = readFileSync(path);
  const newline = file.indexOf(0x0a);
  if (newline < 0) throw new Error('нет шапки');
  const header = JSON.parse(file.subarray(0, newline).toString('utf8')) as Header;
  function* rows(): Generator<string> {
    let offset = newline + 1;
    while (offset < file.length) {
      const length = file.readUInt32BE(offset);
      const end = offset + 4 + length;
      if (end > file.length) throw new Error('блок обрезан');
      yield* gunzipSync(file.subarray(offset + 4, end)).toString('utf8').split('\n');
      offset = end;
    }
  }
  return { header, rows: rows() };
}

interface Header {
  format?: unknown;
  writtenAtMs?: unknown;
  fingerprint?: unknown;
  count?: unknown;
  adminSources?: unknown;
}

export function readRegistrySnapshot(
  path: string,
  fingerprint: string,
  nowMs: number,
  maxAgeMs = REGISTRY_SNAPSHOT_MAX_AGE_MS,
): SnapshotRead {
  const companies: DirectoryCompany[] = [];
  let header: Header;
  try {
    const parts = readParts(path);
    header = parts.header;
    const rejected = headerRejection(header, fingerprint, nowMs, maxAgeMs);
    if (rejected) return { ok: false, reason: rejected };
    for (const line of parts.rows) companies.push(rowToCompany(JSON.parse(line) as CompanyRow));
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    return { ok: false, reason: code === 'ENOENT' ? 'снимка нет' : 'снимок не читается' };
  }
  if (companies.length === 0) return { ok: false, reason: 'в снимке нет компаний' };
  if (companies.length !== header.count) return { ok: false, reason: 'снимок записан не до конца' };
  const adminSources = Array.isArray(header.adminSources) ? header.adminSources : [];
  return {
    ok: true,
    ageMs: nowMs - (header.writtenAtMs as number),
    inputs: { companies, adminSources: adminSources as RegisteredVacancySource[] },
  };
}

function headerRejection(
  header: Header,
  fingerprint: string,
  nowMs: number,
  maxAgeMs: number,
): string | undefined {
  if (header.format !== FORMAT || typeof header.writtenAtMs !== 'number') return 'другой формат снимка';
  if (header.fingerprint !== fingerprint) return 'отпечаток читающего кода или окружения не совпал';
  if (nowMs - header.writtenAtMs > maxAgeMs) return `снимок старше ${Math.round(maxAgeMs / 3_600_000)} ч`;
  return undefined;
}
