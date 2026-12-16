// @vitest-environment node
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { describe, expect, it } from 'vitest';
import { REACT_PRODUCTION } from './reactProduction.mjs';

const ENTRY = `
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
export const html = renderToStaticMarkup(createElement('p', null, 'ok'));
export const env = () => process.env.NODE_ENV;
`;

describe('react in the server bundles (B871)', () => {
  it('takes only the production builds and leaves our own NODE_ENV alone', async () => {
    const result = await build({
      stdin: { contents: ENTRY, resolveDir: process.cwd(), loader: 'js' },
      bundle: true,
      platform: 'node',
      format: 'esm',
      write: false,
      metafile: true,
      plugins: [REACT_PRODUCTION],
      banner: {
        js: "import{createRequire as r}from'node:module';const require=r(import.meta.url);",
      },
    });
    const shipped = Object.entries(Object.values(result.metafile.outputs)[0].inputs)
      .filter(([, input]) => input.bytesInOutput > 0)
      .map(([path]) => path);

    expect(shipped.filter((path) => path.includes('.development.'))).toEqual([]);
    expect(shipped.some((path) => path.includes('react-dom-server'))).toBe(true);

    const dir = mkdtempSync(join(tmpdir(), 'react-production-'));
    try {
      const file = join(dir, 'bundle.mjs');
      writeFileSync(file, result.outputFiles[0].text);
      const bundle = await import(/* @vite-ignore */ pathToFileURL(file).href);
      expect(bundle.html).toBe('<p>ok</p>');
      expect(bundle.env()).toBe(process.env.NODE_ENV);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
