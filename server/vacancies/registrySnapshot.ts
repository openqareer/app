import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import type { RegisteredVacancySource } from './defaultVacancySources';

/**
 * B901 (прод 21.12): старт слота веба шёл 74–143 с и на 12:21 перешёл 180 с. Почти всё время ушло на
 * реестр площадок: справочник компаний (15 с), пути paylocity/join (9 с), новые провайдеры (19 с, лимит
 * растёт на 2000 досок в сутки), разбор свидетельств. Обслуживание строит реестр на своём старте и
 * кладёт снимок рядом с базой; веб берёт готовый снимок, а считает сам, только если его нет или он
 * старше недели.
 */
export const REGISTRY_SNAPSHOT_MAX_AGE_MS = 7 * 24 * 3_600_000;
const FORMAT = 1;

export function registrySnapshotPath(databasePath: string): string {
  return `${databasePath}.registry.json`;
}

export function writeRegistrySnapshot(
  path: string,
  sources: readonly RegisteredVacancySource[],
  nowMs: number,
): void {
  const temporary = `${path}.${process.pid}.tmp`;
  writeFileSync(temporary, JSON.stringify({ format: FORMAT, writtenAtMs: nowMs, sources }));
  renameSync(temporary, path);
}

export function readRegistrySnapshot(
  path: string,
  nowMs: number,
): RegisteredVacancySource[] | null {
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8')) as {
      format?: unknown;
      writtenAtMs?: unknown;
      sources?: unknown;
    };
    if (parsed.format !== FORMAT || typeof parsed.writtenAtMs !== 'number') return null;
    if (nowMs - parsed.writtenAtMs > REGISTRY_SNAPSHOT_MAX_AGE_MS) return null;
    if (!Array.isArray(parsed.sources) || parsed.sources.length === 0) return null;
    return parsed.sources as RegisteredVacancySource[];
  } catch {
    return null;
  }
}
