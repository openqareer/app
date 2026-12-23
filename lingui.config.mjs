import { extractor } from './scripts/i18n/messages.mjs';

/** B845: русский текст в коде — источник и ключ; словарь нужен только остальным языкам. */
export default {
  sourceLocale: 'ru',
  locales: ['en', 'de', 'es', 'pt-BR', 'fr'],
  // Строка без немецкого, испанского, португальского или французского перевода показывается
  // по-английски, а не по-русски.
  fallbackLocales: { de: 'en', es: 'en', 'pt-BR': 'en', fr: 'en' },
  catalogs: [{ path: 'shared/i18n/catalogs/{locale}', include: ['src', 'server', 'shared'] }],
  extractors: [extractor],
  compileNamespace: 'ts',
};
