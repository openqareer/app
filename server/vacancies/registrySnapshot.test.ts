import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildRegistry } from './composeVacancyEngine';
import type { DirectoryCompany } from './companyDirectorySources';
import { DEFAULT_VACANCY_SOURCES } from './defaultVacancySources';
import {
  REGISTRY_SNAPSHOT_MAX_AGE_MS,
  readRegistrySnapshot,
  registryFingerprint,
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
const FP = registryFingerprint(['reader-v1'], { A: '1' });
const COMPANY: DirectoryCompany = {
  companyKey: 'acme',
  companyName: 'Acme',
  websiteUrl: null,
  careersUrl: null,
  linkedinOrgId: null,
  atsProvider: 'greenhouse',
  atsSlug: 'acme',
  atsPublicUrl: null,
  evidence: null,
};
const INPUTS = { companies: [COMPANY], adminSources: [] };

describe('снимок реестра источников (B901: старт веба не читает реестр из базы 45–140 с)', () => {
  it('отдаёт прочитанное из базы без потерь и называет возраст', () => {
    const path = registrySnapshotPath(databasePath());
    writeRegistrySnapshot(path, INPUTS, FP, NOW);
    expect(readRegistrySnapshot(path, FP, NOW + 1_000)).toEqual({ ok: true, inputs: INPUTS, ageMs: 1_000 });
  });

  it('называет причину отказа: нет файла, возраст, формат, битый, пустой, другой отпечаток', () => {
    const path = registrySnapshotPath(databasePath());
    const reason = (at = NOW, fp = FP) => {
      const read = readRegistrySnapshot(path, fp, at);
      return read.ok ? 'ok' : read.reason;
    };
    expect(reason()).toBe('снимка нет');
    writeRegistrySnapshot(path, INPUTS, FP, NOW);
    expect(reason(NOW + REGISTRY_SNAPSHOT_MAX_AGE_MS + 1)).toContain('старше');
    expect(reason(NOW, registryFingerprint(['reader-v2'], { A: '1' }))).toContain('отпечаток');
    expect(reason(NOW, registryFingerprint(['reader-v1'], { A: '2' }))).toContain('отпечаток');
    writeRegistrySnapshot(path, { companies: [], adminSources: [] }, FP, NOW);
    expect(reason()).toContain('нет компаний');
    writeFileSync(path, '{"format":99}');
    expect(reason()).toContain('формат');
    writeFileSync(path, '{не json');
    expect(reason()).toContain('не читается');
  });

  it('источник есть в коде выпуска, но нет в снимке: веб его видит', () => {
    const added = { ...DEFAULT_VACANCY_SOURCES[0], id: 'src-new-in-release' };
    const registry = buildRegistry(INPUTS, [...DEFAULT_VACANCY_SOURCES, added]);
    expect(registry.map((s) => s.id)).toContain('src-new-in-release');
  });

  it('источник убран из кода выпуска, но был в снимке: веб его не видит', () => {
    const [removed, ...rest] = DEFAULT_VACANCY_SOURCES;
    const inputs = { companies: [COMPANY], adminSources: [] };
    writeRegistrySnapshot(registrySnapshotPath(databasePath()), inputs, FP, NOW);
    const registry = buildRegistry(inputs, rest);
    expect(registry.map((s) => s.id)).not.toContain(removed?.id);
  });
});
