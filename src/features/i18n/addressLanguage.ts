import { interfaceLanguage } from '../../../shared/i18n/t';
import { siteCodeForHtmlLang, splitAppPath } from '../../../shared/siteLanguages';

/**
 * B874: публичная страница говорит на языке своего адреса, а кабинет мог включить словарь
 * аккаунта. `true` — словарь на странице не того языка, что адрес `url`.
 */
export function dictionaryDiffersFromAddress(url: string): boolean {
  const pathname = url.split(/[?#]/u)[0] ?? '/';
  return siteCodeForHtmlLang(interfaceLanguage()) !== splitAppPath(pathname).code;
}
