/**
 * Прод 23.12: архив выпуска перерос 32 МиБ и выкатки встали. Здесь то, что его раздувало и не
 * должно вернуться.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { afterEach, describe, expect, it } from 'vitest';
import { ogImageUrl } from '../shared/seoHead';

const dirs: string[] = [];
afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

async function bundledSources(entry: string): Promise<string[]> {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
    metafile: true,
    outfile: 'bundle.mjs',
    logLevel: 'silent',
    external: ['playwright', 'playwright-core', 'fsevents', 'chromium-bidi'],
  });
  return Object.keys(result.metafile.inputs);
}

describe('переводы интерфейса в фоновых бандлах', () => {
  // Каталоги весят 3 МБ; фоновые процессы отвечают только по-русски.
  it.each([
    'server/maintenance.ts',
    'server/vacancies/textFetchWorker.ts',
    'scripts/run-vacancy-mechanics-worker.ts',
  ])(
    '%s их не несёт',
    async (entry) => {
      const catalogs = (await bundledSources(entry)).filter((path) =>
        path.startsWith('shared/i18n/catalogs/'),
      );
      expect(catalogs).toEqual([]);
    },
    60_000,
  );
});

describe('PDF-движок в релизе', () => {
  it('лежит только сжатым: клиент первым берёт .gz', () => {
    const root = mkdtempSync(join(tmpdir(), 'oq-wasm-'));
    dirs.push(root);
    const assets = join(root, 'dist', 'assets');
    mkdirSync(assets, { recursive: true });
    const engine = Buffer.from('engine-bytes'.repeat(100));
    writeFileSync(join(assets, 'engine-abc.wasm'), engine);

    execFileSync('node', [resolve('scripts/compress-wasm-engine.mjs')], { cwd: root });

    expect(readdirSync(assets)).toEqual(['engine-abc.wasm.gz']);
    expect(gunzipSync(readFileSync(join(assets, 'engine-abc.wasm.gz')))).toEqual(engine);
  });
});

describe('картинки предпросмотра', () => {
  it('лежат только текущей версии: прежние не копятся в релизе', () => {
    const version = /-(v\d+)\.png$/u.exec(ogImageUrl('home'))?.[1];
    const stale = readdirSync('public/og').filter((name) => !name.endsWith(`-${version}.png`));
    expect(stale).toEqual([]);
  });
});
