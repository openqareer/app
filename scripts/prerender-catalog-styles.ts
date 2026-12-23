import { writeFile } from 'node:fs/promises';
import { CATALOG_STYLE, CATALOG_STYLESHEET_PATH } from '../server/vacancies/vacancyCatalogDocument';
import { CATALOG_LANGUAGE_FILE } from '../server/vacancies/catalogLanguageStyle';

/** Таблицы стилей серверного каталога: общая (со шрифтами) и страницы на других языках. */
export async function writeCatalogStylesheets(
  distDirectory: string,
  fontFaces: string,
): Promise<void> {
  await writeFile(`${distDirectory}${CATALOG_STYLESHEET_PATH}`, `${fontFaces}${CATALOG_STYLE}`);
  await writeFile(`${distDirectory}${CATALOG_LANGUAGE_FILE.path}`, CATALOG_LANGUAGE_FILE.css);
}
