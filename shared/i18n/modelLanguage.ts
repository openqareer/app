import type { CabinetLanguage } from './language';

/** B845: язык ответа для указаний модели. Указания пишутся по-русски, поэтому и название русское. */
const IN_LANGUAGE: Readonly<Record<CabinetLanguage, string>> = {
  ru: 'по-русски',
  en: 'по-английски',
  de: 'по-немецки',
  es: 'по-испански',
  'pt-BR': 'по-португальски (Бразилия)',
  fr: 'по-французски',
};

/** «по-немецки»: на каком языке модели писать ответ. */
export function inLanguage(language: CabinetLanguage): string {
  return IN_LANGUAGE[language];
}
