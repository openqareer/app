import { invokeDesktopCommand, isTauriEnvironment } from '../../services/desktop/desktopBridge';

const MAX_LANGUAGES = 10;

export async function desktopLanguages(): Promise<readonly string[]> {
  try {
    const languages = await invokeDesktopCommand<string[]>('system_languages');
    if (languages?.length) return languages;
  } catch {
    // Приложение старше команды: остаётся то, что знает WebView.
  }
  return navigator.languages;
}

/**
 * B845: в `.app` запрос идёт мимо браузера, без `Accept-Language`, поэтому языки системы
 * передаются своим заголовком. В браузере заголовка нет.
 */
export async function systemLanguagesHeader(): Promise<Record<string, string>> {
  if (!isTauriEnvironment()) return {};
  const languages = (await desktopLanguages()).filter((tag) => /^[A-Za-z0-9-]+$/u.test(tag));
  return languages.length
    ? { 'X-OpenQareer-Languages': languages.slice(0, MAX_LANGUAGES).join(',') }
    : {};
}
