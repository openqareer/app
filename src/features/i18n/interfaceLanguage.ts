import {
  acceptedInterfaceLanguage,
  INTERFACE_LANGUAGES,
  isCabinetLanguage,
  SOURCE_LANGUAGE,
  type CabinetLanguage,
  type TranslatedLanguage,
} from '../../../shared/i18n/language';
import {
  AUTH_PATHS,
  authLanguageForHtmlLang,
  type AuthLanguage,
} from '../../../shared/authLanguagePath';
import { invokeDesktopCommand, isTauriEnvironment } from '../../services/desktop/desktopBridge';
import { desktopLanguages } from './systemLanguages';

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
  tellShell(language);
}

/** B874: меню в трее и индикатор записи пишет оболочка приложения, язык ей нужен тот же. */
function tellShell(language: CabinetLanguage): void {
  if (!isTauriEnvironment()) return;
  const shellLanguage = language === SOURCE_LANGUAGE ? 'ru' : 'en';
  void invokeDesktopCommand('set_shell_language', { language: shellLanguage }).catch(
    () => undefined,
  );
}

/**
 * B874: без аккаунта язык берётся у системы, по правилу `/` на сайте (22.12): русский, если он
 * есть в списке где угодно, иначе первый из наших языков в нём, затем английский.
 */
function signedOutLanguage(tags: readonly string[]): CabinetLanguage {
  const list = tags.join(',');
  if (acceptedInterfaceLanguage(list, [SOURCE_LANGUAGE])) return SOURCE_LANGUAGE;
  return acceptedInterfaceLanguage(list, INTERFACE_LANGUAGES) ?? 'en';
}

/** `isStale` — окно уже нарисовано: словарь, приехавший поздно, перевёл бы его наполовину. */
async function applyDictionary(
  language: TranslatedLanguage,
  isStale: () => boolean = () => false,
): Promise<void> {
  try {
    const [{ activateDictionary }, { DICTIONARIES }] = await Promise.all([
      import('./activateDictionary'),
      import('./dictionaries'),
    ]);
    const { messages } = await DICTIONARIES[language]();
    // Отметку языка для нарисованного окна ставит тот, кто его рисовал.
    if (isStale()) return;
    activateDictionary(language, messages);
    document.documentElement.lang = language;
  } catch {
    // Словарь не загрузился: русский текст лучше пустого экрана.
  }
}

/** Готовит язык до загрузки кабинета; для русского ждать нечего — `null`. */
export function prepareInterfaceLanguage(isStale?: () => boolean): Promise<void> | null {
  loadedLanguage = rememberedLanguage();
  return loadedLanguage === SOURCE_LANGUAGE ? null : applyDictionary(loadedLanguage, isStale);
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
  if (!isTauriEnvironment()) {
    rememberLanguage(SOURCE_LANGUAGE);
    return;
  }
  void desktopLanguages().then((tags) => {
    // Пока словарь не грузили, окно говорит по-русски.
    loadedLanguage ??= SOURCE_LANGUAGE;
    syncInterfaceLanguage(signedOutLanguage(tags));
  });
}

/**
 * B874: запуск приложения, до первой отрисовки. Без сохранённого входа окно говорит на языке
 * системы. Русскому ждать нечего: словарь не грузится, и вход в аккаунт на другом языке
 * обходится без перезагрузки.
 */
export async function prepareDesktopSignInLanguage(
  hasSession: boolean,
  isLate: () => boolean = () => false,
): Promise<void> {
  if (isLate()) return;
  if (!hasSession) {
    const tags = await desktopLanguages();
    // Окно уже нарисовано: запомненный язык посреди сеанса не меняем.
    if (isLate()) return;
    rememberLanguage(signedOutLanguage(tags));
  } else tellShell(rememberedLanguage());
  if (rememberedLanguage() !== SOURCE_LANGUAGE) await prepareInterfaceLanguage(isLate);
}

/**
 * B874: страница «Войти в приложение» в браузере говорит на языке браузера. Загруженным
 * кабинетом это не считается: иначе русский аккаунт перезагружал бы страницу по кругу.
 */
export async function prepareAppSignInLanguage(tags: readonly string[]): Promise<void> {
  const language = signedOutLanguage(tags);
  if (language !== SOURCE_LANGUAGE) await applyDictionary(language);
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

/**
 * B845: язык при открытии сессии; `true` — страница уходит по другому адресу.
 * Пока почта не подтверждена, язык держит адрес страницы: с /en/signup код из письма вводят
 * по-английски, даже если язык аккаунта не записан. С русского адреса аккаунт на другом языке
 * уходит на свою страницу подтверждения. После подтверждения язык берётся из аккаунта.
 * В приложении адресов языков нет: до подтверждения окно держит тот язык, на котором открылось.
 * B874: публичная страница под префиксом языка (`pagePath` не из входа) говорит на языке
 * адреса, поэтому вошедший остаётся на ней и видит свою кнопку кабинета.
 */
export function syncSessionLanguage(
  pageLanguage: AuthLanguage,
  session: { readonly interfaceLanguage?: CabinetLanguage; readonly emailVerified?: boolean },
  pagePath = '/login',
): boolean {
  if (pageLanguage !== 'ru' && !AUTH_PATHS.includes(pagePath)) return false;
  if (session.emailVerified === false) {
    if (pageLanguage !== 'ru' || isTauriEnvironment()) return false;
    const own = authLanguageForHtmlLang(session.interfaceLanguage ?? SOURCE_LANGUAGE);
    if (own) {
      window.location.replace(`/${own}/verify-email`);
      return true;
    }
  }
  return syncInterfaceLanguage(
    session.interfaceLanguage,
    pageLanguage === 'ru' ? undefined : '/app',
  );
}
