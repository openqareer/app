import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'esbuild';
import { describe, expect, it } from 'vitest';
import { permanentPagesAliasPlugin, writePermanentPages } from './permanentPagesBuild.mjs';

async function bundleSitemap() {
  const result = await build({
    entryPoints: ['server/seo/sitemapXml.ts'],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    metafile: true,
    logLevel: 'silent',
    plugins: [permanentPagesAliasPlugin()],
  });
  return { text: result.outputFiles[0].text, inputs: Object.keys(result.metafile.inputs) };
}

describe('постоянные страницы файлом (B901)', () => {
  it('в сборке обслуживания нет реестров статей, руководств и вопросов интервью', async () => {
    const { inputs } = await bundleSitemap();
    for (const prefix of ['shared/blog/', 'shared/interviewQuestions/', 'shared/publicPages.ts']) {
      expect(inputs.filter((path) => path.startsWith(prefix))).toEqual([]);
    }
    expect(inputs).not.toContain('shared/guides/index.ts');
  });

  it('новая статья меняет файл, а не код: карта сайта видит её, бандл тот же', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'pp-build-'));
    try {
      await writePermanentPages(dir);
      const file = join(dir, 'permanent-pages.json');
      const manifest = JSON.parse(readFileSync(file, 'utf8'));
      const before = await bundleSitemap();
      const added = {
        ...manifest.pages[0],
        path: '/blog/brand-new-article',
        title: 'Новая статья',
      };
      writeFileSync(file, JSON.stringify({ ...manifest, pages: [...manifest.pages, added] }));
      const after = await bundleSitemap();
      expect(after.text).toBe(before.text);

      process.env.OPENQAREER_PERMANENT_PAGES = file;
      const module = await import(
        `data:text/javascript;base64,${Buffer.from(after.text).toString('base64')}`
      );
      const paths = module.staticSitemapUrls().map((url) => url.path);
      expect(paths).toContain('/blog/brand-new-article');
      expect(paths).toContain(manifest.pages[0].path);
    } finally {
      delete process.env.OPENQAREER_PERMANENT_PAGES;
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('файл из сборки совпадает с реестром сайта: те же страницы, что видит сайт', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'pp-build-'));
    try {
      const count = await writePermanentPages(dir);
      const manifest = JSON.parse(readFileSync(join(dir, 'permanent-pages.json'), 'utf8'));
      expect(manifest.version).toBe(1);
      expect(manifest.pages).toHaveLength(count);
      expect(manifest.pages.some((page) => page.path.startsWith('/blog/'))).toBe(true);
      expect(manifest.localizedArticles.length).toBeGreaterThan(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
