import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadCompanyDirectorySeed, requireFullSeedPath } from './companyDirectorySeedLoader';

const dirs: string[] = [];

function dataDir(seed?: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'openqareer-data-'));
  dirs.push(dir);
  if (seed !== undefined) {
    mkdirSync(join(dir, 'company-directory'));
    writeFileSync(join(dir, 'company-directory', 'companyDirectorySeed.json'), seed);
  }
  return dir;
}

afterEach(() => {
  vi.restoreAllMocks();
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('seed каталога компаний: полные данные или образец', () => {
  it('берёт полный файл из клона openqareer/data', () => {
    const rows = [{ companyKey: 'a', companyName: 'A' }, { companyKey: 'b', companyName: 'B' }];
    const loaded = loadCompanyDirectorySeed({ OPENQAREER_DATA_DIR: dataDir(JSON.stringify(rows)) });
    expect(loaded.source).toBe('full');
    expect(loaded.records).toHaveLength(2);
  });

  it('без клона берёт образец из репозитория', () => {
    const loaded = loadCompanyDirectorySeed({ OPENQAREER_DATA_DIR: dataDir() });
    expect(loaded.source).toBe('sample');
    expect(loaded.records.length).toBeGreaterThanOrEqual(30);
    expect(loaded.records.length).toBeLessThan(100);
  });

  it('битый или чужой по форме файл не ломает запуск: образец и предупреждение', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(loadCompanyDirectorySeed({ OPENQAREER_DATA_DIR: dataDir('{oops') }).source).toBe('sample');
    expect(loadCompanyDirectorySeed({ OPENQAREER_DATA_DIR: dataDir('[{"x":1}]') }).source).toBe('sample');
    expect(loadCompanyDirectorySeed({ OPENQAREER_DATA_DIR: dataDir('[]') }).source).toBe('sample');
    expect(warn).toHaveBeenCalledTimes(3);
  });

  it('для сценариев на Mac полный seed обязателен', () => {
    expect(() => requireFullSeedPath({})).toThrow(/OPENQAREER_DATA_DIR/u);
    expect(() => requireFullSeedPath({ OPENQAREER_DATA_DIR: dataDir() })).toThrow(/no company-directory/u);
    const dir = dataDir('[]');
    expect(requireFullSeedPath({ OPENQAREER_DATA_DIR: dir })).toBe(
      join(dir, 'company-directory', 'companyDirectorySeed.json'),
    );
  });
});
