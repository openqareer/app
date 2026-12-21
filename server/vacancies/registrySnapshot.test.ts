import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readFileSync, statSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { buildRegistry } from './composeVacancyEngine';
import { companyToRow, rowToCompany, slimCompany } from './directorySlim';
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
    expect(readRegistrySnapshot(path, FP, NOW + 1_000)).toEqual({
      ok: true,
      inputs: { companies: INPUTS.companies.map(slimCompany).map((c) => ({ ...c, atsPublicUrl: c.atsPublicUrl ?? null })), adminSources: [] },
      ageMs: 1_000,
    });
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
    writeFileSync(path, '{"format":99}\n');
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

  it('файл, записанный не до конца, не берётся', () => {
    const path = registrySnapshotPath(databasePath());
    writeRegistrySnapshot(path, { companies: Array.from({ length: 5_000 }, (_, i) => ({ ...COMPANY, companyKey: `k${i}` })), adminSources: [] }, FP, NOW);
    const bytes = readFileSync(path);
    writeFileSync(path, bytes.subarray(0, bytes.length - 10));
    const read = readRegistrySnapshot(path, FP, NOW);
    expect(read.ok ? 'ok' : read.reason).toBe('снимок не читается');
  });

  it('пятитысячный набор с кириллицей проходит без потерь и сжат', () => {
    const path = registrySnapshotPath(databasePath());
    const company = { ...COMPANY, companyName: 'Компания «Ёлка»', careersUrl: 'https://example.com/карьера' };
    writeRegistrySnapshot(path, { companies: Array.from({ length: 5_000 }, (_, i) => ({ ...company, companyKey: `k${i}` })), adminSources: [] }, FP, NOW);
    const read = readRegistrySnapshot(path, FP, NOW);
    expect(read.ok && read.inputs.companies.length).toBe(5_000);
    expect(read.ok && read.inputs.companies[4_999]?.companyName).toBe('Компания «Ёлка»');
    expect(statSync(path).size).toBeLessThan(200_000);
  });
});

describe('урезанное свидетельство даёт тот же реестр (B901)', () => {
  const noise = { notes: 'x'.repeat(900), tags: ['a', 'b'], other: { deep: true } };
  const boards: DirectoryCompany[] = [
    { ...COMPANY, companyKey: 'g1', companyName: 'Gem One', atsProvider: 'gem', atsSlug: 'gem-one',
      evidence: JSON.stringify({ ...noise, ats: { confirmed: true, value: 'gem:gem-one', how: 'link on company pages', junk: 'j' } }) },
    { ...COMPANY, companyKey: 'g2', companyName: 'Gem Two', atsProvider: 'gem', atsSlug: 'gem-two',
      evidence: JSON.stringify({ ...noise, ats: { confirmed: false } }) },
    { ...COMPANY, companyKey: 'r1', companyName: 'Rip One', atsProvider: 'rippling', atsSlug: 'rip-one',
      evidence: JSON.stringify({ ...noise, freehireCandidate: { boards: [{ provider: 'Rippling', slug: 'RIP-ONE', extra: 1 }], x: 2 } }) },
    { ...COMPANY, companyKey: 'r2', companyName: 'Rip Two', atsProvider: 'rippling', atsSlug: 'rip-two',
      evidence: JSON.stringify({ ...noise, verifiedAtsSources: [{ sourceId: 'ats-rippling-rip-two', provider: 'rippling', slug: 'rip-two', z: 1 }] }) },
    { ...COMPANY, companyKey: 'r3', companyName: 'Rip Three', atsProvider: 'rippling', atsSlug: 'rip-three', evidence: JSON.stringify(noise) },
    { ...COMPANY, companyKey: 'gh', companyName: 'Green', atsProvider: 'greenhouse', atsSlug: 'green', evidence: JSON.stringify(noise) },
  ];

  it('реестр из урезанных компаний совпадает с реестром из полных', () => {
    const full = buildRegistry({ companies: boards, adminSources: [] });
    const slim = buildRegistry({ companies: boards.map(slimCompany), adminSources: [] });
    expect(slim).toEqual(full);
    expect(buildRegistry({ companies: boards.map((c) => rowToCompany(companyToRow(c))), adminSources: [] })).toEqual(full);
    expect(full.some((source) => source.id.includes('rip-two'))).toBe(true);
  });

  it('лишнее свидетельство не попадает в снимок', () => {
    const slim = boards.map(slimCompany);
    expect(slim.every((company) => (company.evidence ?? '').length < 300)).toBe(true);
    expect(slim.find((c) => c.companyKey === 'gh')?.evidence ?? null).toBeNull();
  });
});
