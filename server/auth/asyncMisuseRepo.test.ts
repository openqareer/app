import { describe, expect, it } from 'vitest';
import ts from 'typescript';
import { resolve } from 'node:path';
import { scanAsyncMisuse } from './asyncMisuseScan';

/** Весь серверный код, кроме тестов: ни одного Promise там, где ждут значение. */
describe('пропущенный await в серверном коде (B859)', () => {
  it('нет сравнений, условий и проверок доступа с необработанным Promise', () => {
    const root = resolve(__dirname, '../..');
    const configPath = resolve(root, 'tsconfig.json');
    const config = ts.readConfigFile(configPath, ts.sys.readFile);
    const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
    const program = ts.createProgram(
      parsed.fileNames.filter((f) => f.includes('/server/') && !/\.test\.tsx?$/u.test(f)),
      parsed.options,
    );
    const found = scanAsyncMisuse(
      program,
      (file) => file.includes('/server/') && !/\.test\.tsx?$/u.test(file),
    );
    const report = found.map((x) => `${x.file.replace(root, '')}:${x.line} ${x.kind}: ${x.text}`);
    expect(report).toEqual([]);
  }, 600_000);
});
