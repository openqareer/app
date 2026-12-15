import { existsSync, statSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';
import { IpCountryFormatError, buildIpCountryTable, type IpCountryTable } from './ipCountryTable';

const gunzipAsync = promisify(gunzip);

/**
 * B861: страна по IP без обращения к внешним сервисам во время запроса.
 * Источник — DB-IP Lite Country, лицензия CC BY 4.0 (коммерческое использование разрешено при
 * указании источника «IP Geolocation by DB-IP», https://db-ip.com; атрибуция в NOTICE и в политике).
 * Файл в выпуск не кладётся: фоновая загрузка раз в месяц с кэшем на диске. Ошибка загрузки
 * оставляет прежнюю таблицу; нет кэша — признак отсутствует. IP не сохраняется и не логируется.
 */
const FILE_NAME = 'dbip-country-lite.csv.gz';
const MIN_RECORDS = 300_000;
const MIN_RU_RANGES = 1_000;
const FRESH_DAYS = 25;
const FETCH_TIMEOUT_MS = 180_000;
const MAX_COMPRESSED_BYTES = 120 * 1024 * 1024;
const MAX_CSV_BYTES = 400 * 1024 * 1024;
const DAY_MS = 86_400_000;

export function ipCountryDownloadUrl(date: Date, monthOffset = 0): string {
  const shifted = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + monthOffset, 1));
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  return `https://download.db-ip.com/free/dbip-country-lite-${shifted.getUTCFullYear()}-${month}.csv.gz`;
}

interface DirectoryLog {
  info(details: Record<string, unknown>, message: string): void;
  warn(details: Record<string, unknown>, message: string): void;
}

export interface IpCountryDirectoryOptions {
  readonly cacheDir: string;
  readonly fetchImpl?: (url: string, init?: RequestInit) => Promise<Response>;
  readonly now?: () => number;
  readonly minRecords?: number;
  readonly minRuRanges?: number;
  readonly log?: DirectoryLog;
}

export type RefreshResult = 'fresh' | 'updated' | 'failed';

export class IpCountryDirectory {
  private table: IpCountryTable | null = null;
  private readonly file: string;

  constructor(private readonly options: IpCountryDirectoryOptions) {
    this.file = join(options.cacheDir, FILE_NAME);
  }

  /** Синхронный поиск по памяти; сеть и диск не трогает. */
  lookup(ip: string): string | null {
    return this.table?.lookup(ip) ?? null;
  }

  private async parse(compressed: Buffer): Promise<IpCountryTable> {
    let csv: Buffer;
    try {
      csv = await gunzipAsync(compressed, { maxOutputLength: MAX_CSV_BYTES });
    } catch {
      throw new IpCountryFormatError('not-gzip');
    }
    return buildIpCountryTable(csv, {
      minRecords: this.options.minRecords ?? MIN_RECORDS,
      minRuRanges: this.options.minRuRanges ?? MIN_RU_RANGES,
    });
  }

  /** Причина отказа и счётчики строк (без содержимого файла): по ним правят порог. */
  private logRejected(message: string, error: unknown): void {
    const details =
      error instanceof IpCountryFormatError
        ? { reason: error.reason, ...error.stats }
        : { reason: 'error', errorName: error instanceof Error ? error.name : 'UnknownError' };
    this.options.log?.warn(details, message);
  }

  async loadFromDisk(): Promise<boolean> {
    if (!existsSync(this.file)) return false;
    try {
      this.table = await this.parse(await readFile(this.file));
      return true;
    } catch (error) {
      this.logRejected('ip-country-cache-rejected', error);
      return false;
    }
  }

  private cacheAgeMs(now: number): number {
    return existsSync(this.file) ? now - statSync(this.file).mtimeMs : Number.POSITIVE_INFINITY;
  }

  async refresh(): Promise<RefreshResult> {
    const now = (this.options.now ?? Date.now)();
    if (this.table && this.cacheAgeMs(now) < FRESH_DAYS * DAY_MS) return 'fresh';
    const fetchImpl = this.options.fetchImpl ?? fetch;
    for (const offset of [0, -1]) {
      const url = ipCountryDownloadUrl(new Date(now), offset);
      try {
        const response = await fetchImpl(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
        if (!response.ok) {
          this.options.log?.warn({ reason: 'http-status', status: response.status }, 'ip-country-download-rejected');
          continue;
        }
        const compressed = Buffer.from(await response.arrayBuffer());
        if (compressed.length > MAX_COMPRESSED_BYTES) {
          this.options.log?.warn({ reason: 'too-large', bytes: compressed.length }, 'ip-country-download-rejected');
          continue;
        }
        const table = await this.parse(compressed);
        await mkdir(this.options.cacheDir, { recursive: true });
        const temporary = `${this.file}.${process.pid}.tmp`;
        await writeFile(temporary, compressed);
        await rename(temporary, this.file);
        this.table = table;
        this.options.log?.info({ records: table.records }, 'ip-country-updated');
        return 'updated';
      } catch (error) {
        this.logRejected('ip-country-refresh-failed', error);
        return 'failed';
      }
    }
    this.options.log?.warn({}, 'ip-country-refresh-unavailable');
    return 'failed';
  }
}
