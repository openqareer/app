import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { describe, expect, it } from 'vitest';
import { assertBundlesCarry, computeRegistryFingerprint } from './registryFingerprintBuild.mjs';

const FINGERPRINT_MODULE = resolve('server/vacancies/registryFingerprint.ts');
const ENVIRONMENT = { A: '1', B: '20000' };

/** Два файла с разным окружением имён: совпадающие имена верхнего уровня esbuild переименовывает по-разному. */
async function bundle(directory, name, prelude, fingerprint) {
  const entry = join(directory, `${name}.ts`);
  writeFileSync(
    entry,
    `${prelude}\nimport { registryFingerprintNow } from ${JSON.stringify(FINGERPRINT_MODULE)};\n` +
      `export const value = registryFingerprintNow(${JSON.stringify(ENVIRONMENT)});\nexport const noise = clean;\n`,
  );
  const outfile = join(directory, `${name}.mjs`);
  await build({
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node24',
    outfile,
    logLevel: 'silent',
    define: { __OPENQAREER_REGISTRY_FP__: JSON.stringify(fingerprint) },
  });
  return outfile;
}

describe('отпечаток чтения реестра в двух сборках (B901)', () => {
  it('server.mjs и maintenance.mjs дают один отпечаток, хотя имена в них переименованы по-разному', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'oq-fp-'));
    try {
      const fingerprint = await computeRegistryFingerprint();
      const web = await bundle(directory, 'web', 'const clean = 1;', fingerprint);
      const maintenance = await bundle(directory, 'maintenance', 'function clean() { return 2; }', fingerprint);
      assertBundlesCarry(fingerprint, [web, maintenance]);
      const [a, b] = await Promise.all([web, maintenance].map((file) => import(pathToFileURL(file).href)));
      expect(a.value).toBe(b.value);
      expect(() => assertBundlesCarry('нет-такого', [web, maintenance])).toThrow(/не найден/);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 60_000);
});
