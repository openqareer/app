import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { releaseFile } from './releaseFile';

const root = mkdtempSync(join(tmpdir(), 'oq-release-file-'));
mkdirSync(join(root, 'data/geonames'), { recursive: true });
mkdirSync(join(root, 'chunks/text-fetch'), { recursive: true });
writeFileSync(join(root, 'data/geonames/cities.json.gz'), 'x');
afterAll(() => rmSync(root, { recursive: true, force: true }));

const moduleAt = (path: string): string => pathToFileURL(join(root, path)).href;

describe('B920: файл данных рядом с кодом выпуска', () => {
  it.each(['server.mjs', 'chunks/text-fetch/boot.mjs'])('%s находит один и тот же файл', (from) => {
    expect(releaseFile('data/geonames/cities.json.gz', moduleAt(from))).toBe(
      join(root, 'data/geonames/cities.json.gz'),
    );
  });

  it('отсутствующий файл — понятная ошибка с его именем', () => {
    expect(() => releaseFile('data/geonames/none.gz', moduleAt('server.mjs'))).toThrow(
      /release_file_missing: data\/geonames\/none\.gz/u,
    );
  });

  it('сборка вне выпуска (проверка оболочки, тесты потоков) берёт файл из исходников', () => {
    const outside = mkdtempSync(join(tmpdir(), 'oq-harness-'));
    const from = pathToFileURL(join(outside, 'harness.mjs')).href;
    const source = 'server/domain/data/geonames/cities.json.gz';
    expect(releaseFile(['data/geonames/cities.json.gz', source], from)).toBe(
      join(process.cwd(), source),
    );
    rmSync(outside, { recursive: true, force: true });
  });
});
