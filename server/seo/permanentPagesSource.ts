/**
 * Постоянные страницы из кода: так их видит сайт и так сборка пишет файл для обслуживания. В бандлах
 * обслуживания этот модуль заменён на `permanentPagesFromFile.ts` (scripts/permanentPagesAlias.mjs).
 */
import { LOCALIZED_ARTICLES } from '../../shared/guides/localized';
import { publicPages } from '../../shared/publicPages';
import type { PermanentPages } from './permanentPagesTypes';

export function readPermanentPages(): PermanentPages {
  return {
    pages: publicPages(),
    localizedArticles: LOCALIZED_ARTICLES.map(({ language, kind, slug }) => ({
      language,
      kind,
      slug,
    })),
  };
}
