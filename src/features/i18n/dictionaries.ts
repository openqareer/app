import type { Messages } from '@lingui/core';
import type { TranslatedLanguage } from '../../../shared/i18n/language';

/** Каждый словарь — отдельный кусок сборки: грузится только выбранный язык. */
export const DICTIONARIES: Readonly<
  Record<TranslatedLanguage, () => Promise<{ readonly messages: Messages }>>
> = {
  en: () => import('../../../shared/i18n/catalogs/en'),
  de: () => import('../../../shared/i18n/catalogs/de'),
  es: () => import('../../../shared/i18n/catalogs/es'),
  'pt-BR': () => import('../../../shared/i18n/catalogs/pt-BR'),
  fr: () => import('../../../shared/i18n/catalogs/fr'),
};
