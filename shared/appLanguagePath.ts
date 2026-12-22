/**
 * B919: инструменты открываются на языке сайта тем же приложением, что и страницы входа:
 * `/de/tools/salary-calculator` маршрутизатор видит как `/tools/salary-calculator`.
 */
import {
  localizeAuthTarget,
  splitAuthPath,
  TRANSLATED_AUTH_LANGUAGES,
  type AuthLanguage,
  type SplitAuthPath,
} from './authLanguagePath';

/** Переведённые инструменты. Тот же список открывает адреса и карту сайта. */
export const LOCALIZED_TOOL_PATHS: readonly string[] = ['/tools/salary-calculator'];

export function splitAppPath(pathname: string): SplitAuthPath {
  const auth = splitAuthPath(pathname);
  if (auth.language !== 'ru') return auth;
  for (const language of TRANSLATED_AUTH_LANGUAGES) {
    const prefix = `/${language}`;
    if (!pathname.startsWith(`${prefix}/`)) continue;
    const rest = pathname.slice(prefix.length).replace(/\/$/u, '');
    if (LOCALIZED_TOOL_PATHS.includes(rest)) return { language, path: rest };
  }
  return auth;
}

/** Ссылка внутри приложения на своём языке: вход и переведённые инструменты. */
export function localizeAppTarget(target: string, language: AuthLanguage): string {
  if (language === 'ru') return target;
  const [path = ''] = target.split(/(?=[?#])/u);
  return LOCALIZED_TOOL_PATHS.includes(path)
    ? `/${language}${target}`
    : localizeAuthTarget(target, language);
}
