import { readFileSync } from 'node:fs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

/**
 * B901: отпечаток чтения реестра считается один раз при сборке из исходников и вшивается строкой в
 * server.mjs и maintenance.mjs. Из `fn.toString()` он зависел бы от имён, которые esbuild переименовывает
 * по-разному в двух файлах, и снимок веб не взял бы никогда.
 */
export async function computeRegistryFingerprint() {
  const directory = mkdtempSync(join(tmpdir(), 'oq-registry-fp-'));
  try {
    const outfile = join(directory, 'registryFingerprint.mjs');
    await build({
      entryPoints: ['server/vacancies/registryFingerprint.ts'],
      bundle: true,
      platform: 'node',
      format: 'esm',
      target: 'node24',
      outfile,
      logLevel: 'silent',
    });
    const module = await import(pathToFileURL(outfile).href);
    return module.readerFingerprint();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

/** Оба файла обязаны нести один и тот же отпечаток: иначе веб и обслуживание не поделятся снимком. */
export function assertBundlesCarry(fingerprint, files) {
  const missing = files.filter((file) => !readFileSync(file, 'utf8').includes(JSON.stringify(fingerprint)));
  if (missing.length > 0) {
    throw new Error(`Отпечаток реестра ${fingerprint} не найден в: ${missing.join(', ')}`);
  }
}
