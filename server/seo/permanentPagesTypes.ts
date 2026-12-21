import type { PublicPage } from '../../shared/publicPages';
import type { LocalizedArticleRef } from '../../shared/guides/localizedPaths';

/**
 * B901: постоянные страницы сайта (блог, руководства, вопросы интервью, инструменты) и ссылки на переведённые
 * статьи. Сайт берёт их из кода, обслуживание — из файла релиза, чтобы новая статья не меняла код обслуживания.
 */
export interface PermanentPages {
  readonly pages: readonly PublicPage[];
  readonly localizedArticles: readonly LocalizedArticleRef[];
}

export const PERMANENT_PAGES_FILE = 'permanent-pages.json';
export const PERMANENT_PAGES_VERSION = 1;

export interface PermanentPagesManifest extends PermanentPages {
  readonly version: typeof PERMANENT_PAGES_VERSION;
}
