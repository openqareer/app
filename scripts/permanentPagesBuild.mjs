import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

/**
 * B901: постоянные страницы (блог, руководства, вопросы интервью, инструменты) сайт берёт из кода, а
 * обслуживание и поток тяжёлых чтений — из файла релиза `permanent-pages.json`. Новая статья меняет файл, но не
 * код обслуживания, и перезапуск не нужен. Сборка пишет файл из тех же реестров, из которых строит страницы сайт.
 */
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FROM_FILE = join(ROOT, 'server/seo/permanentPagesFromFile.ts');

/** В сборках обслуживания реестр страниц из кода заменён чтением файла. */
export function permanentPagesAliasPlugin() {
  return {
    name: 'permanent-pages-from-file',
    setup(pluginBuild) {
      pluginBuild.onResolve({ filter: /[\\/]permanentPagesSource$/ }, () => ({ path: FROM_FILE }));
    },
  };
}

async function loadRegistry() {
  const result = await build({
    entryPoints: [join(ROOT, 'server/seo/permanentPagesSource.ts')],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
  });
  const source = result.outputFiles[0].text;
  return import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
}

/** Пишет `permanent-pages.json` в каталог релиза и возвращает число страниц. */
export async function writePermanentPages(distDir) {
  const { readPermanentPages } = await loadRegistry();
  const { pages, localizedArticles } = readPermanentPages();
  mkdirSync(distDir, { recursive: true });
  writeFileSync(
    join(distDir, 'permanent-pages.json'),
    `${JSON.stringify({ version: 1, pages, localizedArticles })}\n`,
  );
  return pages.length;
}
