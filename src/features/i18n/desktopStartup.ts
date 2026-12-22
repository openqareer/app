/**
 * B874: запуск окна приложения. До первой отрисовки нужны язык и словарь, а спрашивает их
 * окно у оболочки. Зависшая команда оставила бы окно пустым навсегда, и такую версию не
 * починить выпуском: обновление предлагает само окно. Поэтому у всей цепочки есть предел.
 */
import { SOURCE_LANGUAGE } from '../../../shared/i18n/language';
import { getStoredSessionToken } from '../coach/apiClient';
import { readSavedDesktopSessionToken } from '../../services/desktop/desktopSessionToken';
import { markLoadedLanguage, prepareDesktopSignInLanguage } from './interfaceLanguage';

/** Окно рисуется не позже чем через столько. */
export const DESKTOP_START_LIMIT_MS = 1_500;

/** Ждёт работу не дольше предела; `true` — успела, ошибка тоже считается ответом. */
function within(work: Promise<unknown>, ms: number): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), ms);
    const done = () => {
      clearTimeout(timer);
      resolve(true);
    };
    void work.then(done, done);
  });
}

/** Вход может лежать только в файле приложения: WebKit теряет `localStorage` (B327). */
async function hasDesktopSession(): Promise<boolean> {
  return Boolean(
    getStoredSessionToken() ?? (await readSavedDesktopSessionToken().catch(() => null)),
  );
}

/**
 * Рисует окно ровно один раз. Не успела цепочка — рисуем как есть, а поздний ответ и поздний
 * словарь нарисованного не меняют: они подействуют при следующем запуске, без перезагрузки.
 */
export async function openDesktopWindow(mount: () => void): Promise<void> {
  let late = false;
  const ready = await within(
    hasDesktopSession().then((signedIn) => prepareDesktopSignInLanguage(signedIn, () => late)),
    DESKTOP_START_LIMIT_MS,
  );
  late = true;
  // Окно сейчас нарисуется на русском: аккаунт на другом языке перезагрузит его, как обычно.
  if (!ready) markLoadedLanguage(SOURCE_LANGUAGE);
  mount();
}
