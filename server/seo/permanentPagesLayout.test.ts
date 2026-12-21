import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildSync } from 'esbuild';
import { afterEach, describe, expect, it } from 'vitest';

const READER = join(__dirname, 'permanentPagesFromFile.ts');

const MAIN = `
import { Worker } from 'node:worker_threads';
import { permanentPagesPath } from ${JSON.stringify(READER)};
const worker = new Worker(new URL('./w.mjs', import.meta.url), { workerData: { permanentPages: permanentPagesPath() } });
worker.on('message', (message) => console.log(JSON.stringify(message)));
worker.on('error', (error) => console.log(JSON.stringify({ error: error.message })));
`;
const WORKER = `
import { parentPort, workerData } from 'node:worker_threads';
import { readPermanentPages, setPermanentPagesPath } from ${JSON.stringify(READER)};
setPermanentPagesPath(workerData.permanentPages);
try { parentPort.postMessage({ paths: readPermanentPages().pages.map((page) => page.path) }); }
catch (error) { parentPort.postMessage({ error: error.message }); }
`;

function bundle(source: string, outfile: string): void {
  const entry = `${outfile}.ts`;
  writeFileSync(entry, source);
  buildSync({
    entryPoints: [entry],
    outfile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
  });
}

const manifest = (...paths: string[]): string =>
  JSON.stringify({
    version: 1,
    pages: paths.map((path) => ({ path, title: path, description: 'd', group: 'Блог' })),
    localizedArticles: [],
  });

/** Раскладка прода: /srv/openqareer/{releases/<sha>, current, maintenance} со ссылками. */
function layout(root: string): void {
  for (const sha of ['old', 'new']) {
    const release = join(root, 'releases', sha);
    mkdirSync(release, { recursive: true });
    bundle(MAIN, join(release, 'maintenance.mjs'));
    bundle(WORKER, join(release, 'w.mjs'));
    writeFileSync(
      join(release, 'permanent-pages.json'),
      manifest('/blog/a', ...(sha === 'new' ? ['/blog/fresh-article'] : [])),
    );
  }
}

const run = (root: string): { paths?: string[]; error?: string } =>
  JSON.parse(
    execFileSync(process.execPath, [join(root, 'maintenance', 'maintenance.mjs')], {
      encoding: 'utf8',
      env: { PATH: process.env.PATH ?? '' },
    }).trim(),
  );

describe('постоянные страницы в потоке на раскладке прода (B901)', () => {
  let root = '';
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it('поток читает файл из current, а не из releases/current', () => {
    root = mkdtempSync(join(tmpdir(), 'pp-layout-'));
    layout(root);
    symlinkSync('releases/new', join(root, 'current'));
    symlinkSync('releases/new', join(root, 'maintenance'));
    expect(run(root).paths).toEqual(['/blog/a', '/blog/fresh-article']);
  });

  it('current переключён на новый релиз, maintenance остался на старом: карта видит новую статью', () => {
    root = mkdtempSync(join(tmpdir(), 'pp-layout-'));
    layout(root);
    symlinkSync('releases/new', join(root, 'current'));
    symlinkSync('releases/old', join(root, 'maintenance'));
    expect(run(root).paths).toEqual(['/blog/a', '/blog/fresh-article']);
  });
});
