import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_VACANCY_SOURCES } from './defaultVacancySources';
import {
  REGISTRY_SNAPSHOT_MAX_AGE_MS,
  readRegistrySnapshot,
  registrySnapshotPath,
  writeRegistrySnapshot,
} from './registrySnapshot';

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});
const databasePath = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'oq-registry-'));
  dirs.push(dir);
  return join(dir, 'oq.db');
};
const NOW = Date.UTC(2026, 11, 21, 12);

describe('снимок реестра источников (B901: старт веба не пересчитывает реестр 45–140 с)', () => {
  it('отдаёт то, что записало обслуживание, без потерь', () => {
    const path = registrySnapshotPath(databasePath());
    writeRegistrySnapshot(path, DEFAULT_VACANCY_SOURCES, NOW);
    expect(readRegistrySnapshot(path, NOW + 1_000)).toEqual(DEFAULT_VACANCY_SOURCES);
  });

  it('старше недели, чужой формат или битый файл не берёт', () => {
    const path = registrySnapshotPath(databasePath());
    expect(readRegistrySnapshot(path, NOW)).toBeNull();
    writeRegistrySnapshot(path, DEFAULT_VACANCY_SOURCES, NOW);
    expect(readRegistrySnapshot(path, NOW + REGISTRY_SNAPSHOT_MAX_AGE_MS + 1)).toBeNull();
    writeFileSync(path, '{"format":99,"writtenAtMs":1,"sources":[]}');
    expect(readRegistrySnapshot(path, NOW)).toBeNull();
    writeFileSync(path, '{не json');
    expect(readRegistrySnapshot(path, NOW)).toBeNull();
  });

  it('не берёт пустой реестр: пустой снимок скрыл бы все площадки', () => {
    const path = registrySnapshotPath(databasePath());
    writeRegistrySnapshot(path, [], NOW);
    expect(readRegistrySnapshot(path, NOW)).toBeNull();
  });
});
