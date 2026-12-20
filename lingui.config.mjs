import { extractor } from './scripts/i18n/messages.mjs';

/** B845: русский текст в коде — источник и ключ; словарь нужен только остальным языкам. */
export default {
  sourceLocale: 'ru',
  locales: ['en', 'de', 'es', 'pt-BR', 'fr'],
  catalogs: [{ path: 'shared/i18n/catalogs/{locale}', include: ['src', 'server', 'shared'] }],
  extractors: [extractor],
  compileNamespace: 'ts',
};
