import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { buildIpCountryTable, type IpCountryTable } from './ipCountryTable';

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

  private parse(compressed: Buffer): IpCountryTable {
    const csv = gunzipSync(compressed, { maxOutputLength: MAX_CSV_BYTES }).toString('utf8');
    return buildIpCountryTable(csv, {
      minRecords: this.options.minRecords ?? MIN_RECORDS,
      minRuRanges: this.options.minRuRanges ?? MIN_RU_RANGES,
    });
  }

  loadFromDisk(): boolean {
    if (!existsSync(this.file)) return false;
    try {
      this.table = this.parse(readFileSync(this.file));
      return true;
    } catch (error) {
      this.options.log?.warn({ errorName: error instanceof Error ? error.name : 'UnknownError' }, 'ip-country-cache-unreadable');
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
        if (!response.ok) continue;
        const compressed = Buffer.from(await response.arrayBuffer());
        if (compressed.length > MAX_COMPRESSED_BYTES) continue;
        const table = this.parse(compressed);
        mkdirSync(this.options.cacheDir, { recursive: true });
        const temporary = `${this.file}.${process.pid}.tmp`;
        writeFileSync(temporary, compressed);
        renameSync(temporary, this.file);
        this.table = table;
        this.options.log?.info({ records: table.records }, 'ip-country-updated');
        return 'updated';
      } catch (error) {
        this.options.log?.warn({ errorName: error instanceof Error ? error.name : 'UnknownError' }, 'ip-country-refresh-failed');
        return 'failed';
      }
    }
    this.options.log?.warn({}, 'ip-country-refresh-unavailable');
    return 'failed';
  }
}
