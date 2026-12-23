/**
 * B874: вход, регистрация, подтверждение почты и сброс пароля на языке сайта.
 * Русские адреса прежние, английские стоят под `/en`. Страницы одни и те же: язык
 * им задаёт префикс, а тексты берутся из словаря интерфейса (B845).
 */
/** Языки с готовыми страницами входа. Остальные до перевода кабинета ведут на русские. */
export const TRANSLATED_AUTH_LANGUAGES = ['en', 'de', 'es', 'pt-br', 'fr'] as const;
export type TranslatedAuthLanguage = (typeof TRANSLATED_AUTH_LANGUAGES)[number];
export type AuthLanguage = 'ru' | TranslatedAuthLanguage;

export const AUTH_PATHS: readonly string[] = [
  '/login',
  '/signup',
  '/verify-email',
  '/reset-password',
];

export interface SplitAuthPath {
  readonly language: AuthLanguage;
  /** Русский адрес страницы: по нему работает маршрутизатор. */
  readonly path: string;
}

export function isTranslatedAuthLanguage(value: string): value is TranslatedAuthLanguage {
  return (TRANSLATED_AUTH_LANGUAGES as readonly string[]).includes(value);
}

/** `html lang` вроде `pt-BR` против префикса адреса `pt-br`. */
export function authLanguageForHtmlLang(htmlLang: string): TranslatedAuthLanguage | undefined {
  const code = htmlLang.toLowerCase();
  return isTranslatedAuthLanguage(code) ? code : undefined;
}

export function splitAuthPath(pathname: string): SplitAuthPath {
  for (const language of TRANSLATED_AUTH_LANGUAGES) {
    const prefix = `/${language}`;
    if (!pathname.startsWith(`${prefix}/`)) continue;
    const rest = pathname.slice(prefix.length).replace(/\/$/u, '');
    if (AUTH_PATHS.includes(rest)) return { language, path: rest };
  }
  return { language: 'ru', path: pathname };
}

/** Куда вести ссылку внутри потока входа: на своём языке остаётся на своём. */
export function localizeAuthTarget(target: string, language: AuthLanguage): string {
  if (language === 'ru') return target;
  const [path = '', query = ''] = target.split(/(?=\?)/u);
  return AUTH_PATHS.includes(path) ? `/${language}${path}${query}` : target;
}

/**
 * Адрес входа или регистрации для страницы сайта на языке `code`. Языки с готовым входом ведут на свои
 * страницы, остальные до готовности входа оставляют русский адрес.
 */
export function authHrefFor(path: string, code: string): string {
  return localizeAuthTarget(path, isTranslatedAuthLanguage(code) ? code : 'ru');
}
