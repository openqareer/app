import { mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  permanentPagesPath,
  readPermanentPages,
  resetPermanentPagesForTest,
} from './permanentPagesFromFile';

const page = (path: string) => ({
  path,
  title: path,
  description: 'd',
  group: 'Блог',
  updatedAt: '2026-12-01',
});
const manifest = (...paths: string[]) =>
  JSON.stringify({ version: 1, pages: paths.map(page), localizedArticles: [] });

describe('постоянные страницы обслуживания из файла релиза (B901)', () => {
  let dir = '';
  let file = '';
  beforeEach(() => {
    resetPermanentPagesForTest();
    dir = mkdtempSync(join(tmpdir(), 'pp-'));
    file = join(dir, 'permanent-pages.json');
  });
  afterEach(() => {
    vi.restoreAllMocks();
    rmSync(dir, { recursive: true, force: true });
  });

  it('читает файл и перечитывает, когда он изменился', () => {
    writeFileSync(file, manifest('/blog/a'));
    expect(readPermanentPages(file).pages.map((p) => p.path)).toEqual(['/blog/a']);
    writeFileSync(file, manifest('/blog/a', '/blog/new'));
    utimesSync(file, new Date(Date.now() + 5_000), new Date(Date.now() + 5_000));
    expect(readPermanentPages(file).pages.map((p) => p.path)).toEqual(['/blog/a', '/blog/new']);
  });

  it('файл повреждён: предупреждение и прошлые страницы, не пустой список', () => {
    const warn = vi.spyOn(process, 'emitWarning').mockImplementation(() => undefined);
    writeFileSync(file, manifest('/blog/a'));
    readPermanentPages(file);
    writeFileSync(file, '{"version":1,"pages":[');
    utimesSync(file, new Date(Date.now() + 5_000), new Date(Date.now() + 5_000));
    expect(readPermanentPages(file).pages.map((p) => p.path)).toEqual(['/blog/a']);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('файла нет и прошлых страниц нет: ошибка, а не пустая карта', () => {
    expect(() => readPermanentPages(join(dir, 'missing.json'))).toThrow(/no earlier pages/);
  });

  it('путь: рядом со ссылкой обслуживания, current, либо явный', () => {
    expect(permanentPagesPath({}, '/srv/openqareer/maintenance/maintenance.mjs')).toBe(
      '/srv/openqareer/current/permanent-pages.json',
    );
    expect(permanentPagesPath({ OPENQAREER_PERMANENT_PAGES: '/x.json' }, '/a/b/c.mjs')).toBe(
      '/x.json',
    );
  });
});
