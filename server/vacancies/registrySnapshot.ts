import { createHash } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import type { RegisteredVacancySource } from './defaultVacancySources';
import type { DirectoryCompany } from './companyDirectorySources';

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
const FORMAT = 2;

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

export function writeRegistrySnapshot(
  path: string,
  inputs: RegistryInputs,
  fingerprint: string,
  nowMs: number,
): void {
  const temporary = `${path}.${process.pid}.tmp`;
  writeFileSync(
    temporary,
    JSON.stringify({ format: FORMAT, writtenAtMs: nowMs, fingerprint, inputs }),
  );
  renameSync(temporary, path);
}

export function readRegistrySnapshot(
  path: string,
  fingerprint: string,
  nowMs: number,
  maxAgeMs = REGISTRY_SNAPSHOT_MAX_AGE_MS,
): SnapshotRead {
  let parsed: {
    format?: unknown;
    writtenAtMs?: unknown;
    fingerprint?: unknown;
    inputs?: { companies?: unknown; adminSources?: unknown };
  };
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    return { ok: false, reason: code === 'ENOENT' ? 'снимка нет' : 'снимок не читается' };
  }
  if (parsed.format !== FORMAT || typeof parsed.writtenAtMs !== 'number') {
    return { ok: false, reason: 'другой формат снимка' };
  }
  if (parsed.fingerprint !== fingerprint) {
    return { ok: false, reason: 'отпечаток читающего кода или окружения не совпал' };
  }
  const ageMs = nowMs - parsed.writtenAtMs;
  if (ageMs > maxAgeMs) return { ok: false, reason: `снимок старше ${Math.round(maxAgeMs / 3_600_000)} ч` };
  const { companies, adminSources } = parsed.inputs ?? {};
  if (!Array.isArray(companies) || !Array.isArray(adminSources) || companies.length === 0) {
    return { ok: false, reason: 'в снимке нет компаний' };
  }
  return {
    ok: true,
    ageMs,
    inputs: {
      companies: companies as DirectoryCompany[],
      adminSources: adminSources as RegisteredVacancySource[],
    },
  };
}
