import { build } from 'esbuild';

/**
 * B901 (21.12): тела статей блога (129 файлов) входили в бандлы обслуживания и поток тяжёлых чтений, хотя
 * процессу нужны только адрес, заголовок, описание и даты (карта сайта, llms.txt, IndexNow). Каждая правка
 * текста статьи меняла отпечаток кода и перезапускала обслуживание посреди 17-минутной сборки карты.
 * Для этих бандлов статья заменяется её метаданными; сайт (server.mjs) получает статью целиком.
 */
// Без опережающей проверки: фильтр esbuild — регулярное выражение Go; index.ts отсеивается в обработчике.
const ARTICLE_FILE = /shared[\\/]blog[\\/](?:posts|de|en|es|fr|pt-br)[\\/][^\\/]+\.ts$/;
const INDEX_FILE = /[\\/]index\.ts$/;
/shared[\\/]blog[\\/](?:posts|de|en|es|fr|pt-br)[\\/](?!index\.ts$)[^\\/]+\.ts$/u;

/** Поля, которые читает только страница статьи: у обслуживания они пустые. */
const BODY_ARRAYS = ['sections', 'faq', 'sources', 'queries'];
const BODY_TEXT = ['lead'];
const BODY_OBJECTS = ['short'];

export function slimArticle(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return value;
  if (typeof value.slug !== 'string') return value;
  const slim = { ...value };
  for (const key of BODY_ARRAYS) if (key in slim) slim[key] = [];
  for (const key of BODY_TEXT) if (key in slim) slim[key] = '';
  for (const key of BODY_OBJECTS) delete slim[key];
  return slim;
}

async function evaluate(path) {
  const result = await build({
    entryPoints: [path],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
  });
  const source = result.outputFiles[0].text;
  return import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
}

export function slimArticlesPlugin() {
  return {
    name: 'slim-articles',
    setup(pluginBuild) {
      pluginBuild.onLoad({ filter: ARTICLE_FILE }, async ({ path }) => {
        if (INDEX_FILE.test(path)) return undefined;
        const exported = await evaluate(path);
        const contents = Object.entries(exported)
          .map(([name, value]) => `export const ${name} = ${JSON.stringify(slimArticle(value))};`)
          .join('\n');
        return { contents, loader: 'js' };
      });
    },
  };
}
