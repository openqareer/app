import { readFileSync, statSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ogImageUrl } from '../shared/seoHead';
import { SITE_LANGUAGES } from '../shared/siteLanguages';
import { OG_PICTURES, OG_VERSION } from './og/content.mjs';
import { prerenderShells } from './prerender-career-shell';

const MAX_BYTES = 300 * 1024;
const PNG_WIDTH_OFFSET = 16;
const PNG_HEIGHT_OFFSET = 20;
/** Service documents: they have no address of their own to share. */
const NOT_SHARED = /(?:^|\/)(?:admin|not-found)\.html$/u;

let directory = '';
let pages: { file: string; html: string }[] = [];

function meta(html: string, key: string): string | undefined {
  return new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`, 'u').exec(html)?.[1];
}

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'openqareer-og-'));
  await writeFile(join(directory, 'index.html'), readFileSync('index.html', 'utf8'));
  await prerenderShells(join(directory, 'index.html'), join(directory, 'admin.html'));
  const files = (await readdir(directory, { recursive: true })).filter(
    (file) => file.endsWith('.html') && !NOT_SHARED.test(file),
  );
  pages = await Promise.all(
    files.map(async (file) => ({ file, html: await readFile(join(directory, file), 'utf8') })),
  );
}, 120_000);

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe('B914: share pictures', () => {
  it('every published page has an absolute address of an existing 1200x630 picture', () => {
    expect(pages.length).toBeGreaterThan(100);
    for (const { file, html } of pages) {
      const url = meta(html, 'og:image') ?? '';
      expect(url, file).toMatch(/^https:\/\/openqareer\.com\/og\/[a-z-]+-v\d+\.png$/u);
      expect(meta(html, 'twitter:image'), file).toBe(url);
      expect(meta(html, 'twitter:card'), file).toBe('summary_large_image');
      expect(meta(html, 'og:image:alt'), file).toBeTruthy();
      expect(html.match(/property="og:image"/gu), file).toHaveLength(1);
      const png = readFileSync(`public${new URL(url).pathname}`);
      expect(png.readUInt32BE(PNG_WIDTH_OFFSET), url).toBe(1200);
      expect(png.readUInt32BE(PNG_HEIGHT_OFFSET), url).toBe(630);
    }
  });

  it('home, pricing and FAQ of each language show their own picture', () => {
    const shown = (file: string) =>
      meta(pages.find((page) => page.file === file)?.html ?? '', 'og:image');
    for (const { code } of SITE_LANGUAGES) {
      const folder = code === 'ru' ? '' : `${code}/`;
      const prefix = code === 'ru' ? '' : (`${code}-` as const);
      expect(shown(`${folder}index.html`)).toBe(ogImageUrl(`${prefix}home`));
      expect(shown(`${folder}tariffs.html`)).toBe(ogImageUrl(`${prefix}tariffs`));
      expect(shown(`${folder}faq.html`)).toBe(ogImageUrl(`${prefix}faq`));
      if (code === 'ru') continue;
      for (const page of pages.filter(({ file }) => file.startsWith(folder)))
        expect(meta(page.html, 'og:image'), page.file).toContain(`/og/${code}-`);
    }
  });

  it('every drawn picture is under 300 KB and carries the version pages ask for', () => {
    for (const { name, version = OG_VERSION } of OG_PICTURES) {
      const path = `public/og/${name}-${version}.png`;
      expect(statSync(path).size, path).toBeLessThan(MAX_BYTES);
      expect(ogImageUrl(name), name).toContain(`/og/${name}-${version}.png`);
    }
    expect(ogImageUrl('home')).toContain(`-${OG_VERSION}.png`);
  });

  it('translated pictures have no Cyrillic and no Russian platforms', () => {
    for (const picture of OG_PICTURES.filter(({ lang }) => lang !== 'ru'))
      expect(JSON.stringify(picture), picture.name).not.toMatch(/[\u0400-\u04ff]|hh\.ru/u);
  });
});
