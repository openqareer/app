import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CompanyDirectoryRecord } from './sqliteCompanyDirectoryRepository';
import sampleSeed from './companyDirectorySeed.sample.json';

/** Папка с клоном закрытого репозитория openqareer/data; на сервере её обновляет openqareer-fetch-data. */
export const DEFAULT_DATA_DIR = '/var/lib/openqareer/data-repo';
export const FULL_SEED_FILE = 'company-directory/companyDirectorySeed.json';

export interface LoadedSeed {
  readonly records: readonly CompanyDirectoryRecord[];
  readonly source: 'full' | 'sample';
  readonly path: string | null;
}

export function dataDirectory(env: NodeJS.ProcessEnv = process.env): string | null {
  const configured = env.OPENQAREER_DATA_DIR?.trim();
  return configured ? configured : DEFAULT_DATA_DIR;
}

function isRecord(value: unknown): value is CompanyDirectoryRecord {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Record<string, unknown>;
  return typeof row.companyKey === 'string' && typeof row.companyName === 'string';
}

function readFull(path: string): readonly CompanyDirectoryRecord[] | null {
  if (!existsSync(path)) return null;
  try {
    const parsed: unknown = JSON.parse(readFileSync(path, 'utf8'));
    if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(isRecord)) return parsed;
    console.warn(`company directory seed ${path}: unexpected shape, using the bundled sample`);
  } catch (error) {
    console.warn(`company directory seed ${path}: ${(error as Error).message}, using the bundled sample`);
  }
  return null;
}

/**
 * Seed пустого справочника: полные данные из openqareer/data, если клон есть и читается,
 * иначе небольшой образец из этого репозитория (CI, тесты, свежая установка без ключа).
 */
export function loadCompanyDirectorySeed(env: NodeJS.ProcessEnv = process.env): LoadedSeed {
  const directory = dataDirectory(env);
  if (directory !== null) {
    const path = join(directory, FULL_SEED_FILE);
    const records = readFull(path);
    if (records !== null) return { records, source: 'full', path };
  }
  return {
    records: sampleSeed as unknown as readonly CompanyDirectoryRecord[],
    source: 'sample',
    path: null,
  };
}

/** Путь к полному seed для сценариев на Mac: обязателен клон openqareer/data (OPENQAREER_DATA_DIR). */
export function requireFullSeedPath(env: NodeJS.ProcessEnv = process.env): string {
  const directory = env.OPENQAREER_DATA_DIR?.trim();
  if (!directory) throw new Error('set OPENQAREER_DATA_DIR to a checkout of openqareer/data');
  const path = join(directory, FULL_SEED_FILE);
  if (!existsSync(path)) throw new Error(`no ${FULL_SEED_FILE} in ${directory}`);
  return path;
}
