import {
  isCabinetLanguage,
  SOURCE_LANGUAGE,
  type CabinetLanguage,
  type TranslatedLanguage,
} from '../../../shared/i18n/language';

/** Подсказка до ответа `/auth/me`: словарь нужен раньше, чем исполнятся модули кабинета. */
export const INTERFACE_LANGUAGE_KEY = 'oq_interface_language';

/** Язык, с которым загружен кабинет этой страницы; `null` — кабинет ещё не загружали. */
let loadedLanguage: CabinetLanguage | null = null;

export function rememberedLanguage(): CabinetLanguage {
  try {
    const saved = window.localStorage.getItem(INTERFACE_LANGUAGE_KEY);
    return isCabinetLanguage(saved) ? saved : SOURCE_LANGUAGE;
  } catch {
    return SOURCE_LANGUAGE;
  }
}

function rememberLanguage(language: CabinetLanguage): void {
  try {
    if (language === SOURCE_LANGUAGE) window.localStorage.removeItem(INTERFACE_LANGUAGE_KEY);
    else window.localStorage.setItem(INTERFACE_LANGUAGE_KEY, language);
  } catch {
    // Хранилище закрыто: страница остаётся на русском.
  }
}

async function applyDictionary(language: TranslatedLanguage): Promise<void> {
  try {
    const [{ activateDictionary }, { DICTIONARIES }] = await Promise.all([
      import('./activateDictionary'),
      import('./dictionaries'),
    ]);
    const { messages } = await DICTIONARIES[language]();
    activateDictionary(language, messages);
    document.documentElement.lang = language;
  } catch {
    // Словарь не загрузился: русский текст лучше пустого экрана.
  }
}

/** Готовит язык до загрузки кабинета; для русского ждать нечего — `null`. */
export function prepareInterfaceLanguage(): Promise<void> | null {
  loadedLanguage = rememberedLanguage();
  return loadedLanguage === SOURCE_LANGUAGE ? null : applyDictionary(loadedLanguage);
}

/**
 * B874: страница входа на английском уже включила словарь, хотя кабинет ещё не загружали.
 * Без этой отметки язык аккаунта не с чем сравнивать, и русский кабинет остался бы английским.
 */
export function markLoadedLanguage(language: CabinetLanguage): void {
  loadedLanguage = language;
}

/** Человек вышел: следующему на этом устройстве чужой язык не достаётся. */
export function forgetInterfaceLanguage(): void {
  rememberLanguage(SOURCE_LANGUAGE);
}

/**
 * Сверяет язык страницы с языком аккаунта. Тексты модулей вычислены при загрузке, поэтому другой
 * язык — это перезагрузка; `true` — она началась. Если подсказка не сохранилась, перезагрузка
 * ничего бы не изменила и повторялась бы без конца. `leaveTo` — куда уйти вместо перезагрузки:
 * со страницы входа на английском аккаунт с другим языком уходит прямо в кабинет, а не обратно на форму.
 */
export function syncInterfaceLanguage(
  accountLanguage: CabinetLanguage | undefined,
  leaveTo?: string,
): boolean {
  const language = accountLanguage ?? SOURCE_LANGUAGE;
  rememberLanguage(language);
  if (loadedLanguage === null || loadedLanguage === language) return false;
  if (rememberedLanguage() !== language) return false;
  // Подписи пройденного пути лежат в истории вкладки на прежнем языке.
  window.history.replaceState(null, '');
  if (leaveTo) window.location.replace(leaveTo);
  else window.location.reload();
  return true;
}
