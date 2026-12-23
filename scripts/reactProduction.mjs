import { readFile } from 'node:fs/promises';

/**
 * B871: без `NODE_ENV` на сборке esbuild клал в бандл и production, и development React.
 * Переменная подменяется только во входных файлах пакетов: серверный код читает `NODE_ENV` сам,
 * поэтому общий `define` не годится. Юниты прода и так запускаются с `NODE_ENV=production`.
 */
export const REACT_PRODUCTION = {
  name: 'react-production',
  setup(build) {
    const entryFiles = /[\\/]node_modules[\\/](react|react-dom)[\\/][^\\/]+\.js$/;
    build.onLoad({ filter: entryFiles }, async ({ path }) => ({
      contents: (await readFile(path, 'utf8')).replaceAll('process.env.NODE_ENV', '"production"'),
      loader: 'js',
    }));
  },
};
