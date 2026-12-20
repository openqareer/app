/**
 * B874: вход, регистрация, подтверждение почты и сброс пароля на языке сайта.
 * Русские адреса прежние, английские стоят под `/en`. Страницы одни и те же: язык
 * им задаёт префикс, а тексты берутся из словаря интерфейса (B845).
 */
export type AuthLanguage = 'ru' | 'en';

export const AUTH_PATHS: readonly string[] = [
  '/login',
  '/signup',
  '/verify-email',
  '/reset-password',
];

const PREFIX = '/en';

export interface SplitAuthPath {
  readonly language: AuthLanguage;
  /** Русский адрес страницы: по нему работает маршрутизатор. */
  readonly path: string;
}

export function splitAuthPath(pathname: string): SplitAuthPath {
  if (pathname.startsWith(`${PREFIX}/`)) {
    const rest = pathname.slice(PREFIX.length).replace(/\/$/u, '');
    if (AUTH_PATHS.includes(rest)) return { language: 'en', path: rest };
  }
  return { language: 'ru', path: pathname };
}

/** Куда вести ссылку внутри потока входа: по-английски остаётся по-английски. */
export function localizeAuthTarget(target: string, language: AuthLanguage): string {
  if (language === 'ru') return target;
  const [path = '', query = ''] = target.split(/(?=\?)/u);
  return AUTH_PATHS.includes(path) ? `${PREFIX}${path}${query}` : target;
}

/**
 * Адрес входа или регистрации для страницы сайта на языке `code`. Английский уже ведёт на свои страницы,
 * остальные языки до готовности входа оставляют русский адрес.
 */
export function authHrefFor(path: string, code: string): string {
  return localizeAuthTarget(path, code === 'en' ? 'en' : 'ru');
}
