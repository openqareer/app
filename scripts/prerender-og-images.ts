/**
 * B914: share pictures of the translated pages. Pricing and FAQ have their own
 * picture, every other page of a language shows its home picture.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { withOgImage, type LocalizedOgImageName } from '../shared/seoHead';
import { SITE_LANGUAGES, type SiteLanguageCode } from '../shared/siteLanguages';

const NOT_FOUND_FILE = 'not-found.html';

function pictureOf(code: Exclude<SiteLanguageCode, 'ru'>, file: string): LocalizedOgImageName {
  if (file === 'tariffs.html') return `${code}-tariffs`;
  if (file === 'faq.html') return `${code}-faq`;
  return `${code}-home`;
}

export async function applyLocalizedOgImages(distDirectory: string): Promise<void> {
  for (const { code } of SITE_LANGUAGES) {
    if (code === 'ru') continue;
    const files = await readdir(`${distDirectory}/${code}`);
    for (const file of files) {
      if (!file.endsWith('.html') || file === NOT_FOUND_FILE) continue;
      const path = `${distDirectory}/${code}/${file}`;
      await writeFile(path, withOgImage(await readFile(path, 'utf8'), pictureOf(code, file)));
    }
  }
}
