/**
 * B874: переключатель языка стоит в готовой шапке сразу, поэтому его стили подключает сам
 * документ. Раньше их брал только React: до запуска приложения кнопка стояла без оформления и
 * распирала шапку. Файл тот же, что грузит приложение: найдя ссылку, второй раз оно его не берёт.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import type { Manifest } from 'vite';

const STYLESHEET_KEY = 'src/features/site/siteLanguage.css';
const SWITCHER = 'class="ps-lang is-bar"';
/** У серверных страниц правила переключателя уже лежат в их общем файле. */
const OWN_STYLES = '/assets/server-pages-';

export function withSwitcherStyles(document: string, stylesheet: string): string {
  if (!document.includes(SWITCHER) || document.includes(OWN_STYLES)) return document;
  const tag = `<link rel="stylesheet" crossorigin href="${stylesheet}">`;
  return document.replace('</head>', () => `${tag}</head>`);
}

export async function linkSwitcherStyles(distDirectory: string, manifest: Manifest): Promise<void> {
  const file = manifest[STYLESHEET_KEY]?.file;
  if (!file) throw new Error('Missing emitted language switcher stylesheet');
  const names = (await readdir(distDirectory)).filter((name) => name.endsWith('.html'));
  await Promise.all(
    names.map(async (name) => {
      const path = `${distDirectory}/${name}`;
      const document = await readFile(path, 'utf8');
      const linked = withSwitcherStyles(document, `/${file}`);
      if (linked !== document) await writeFile(path, linked);
    }),
  );
}
