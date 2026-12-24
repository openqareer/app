import {
  invokeDesktopCommand,
  isTauriEnvironment,
} from '../../../../services/desktop/desktopBridge';

/**
 * B947: сообщения работодателей читаются сами, а не только когда открыты «Отклики»: раз в
 * несколько минут настольное приложение смотрит список откликов hh.ru и изменившиеся чаты.
 */
export const HH_CHAT_SCAN_MS = 5 * 60 * 1000;
/** Ответ ушёл: следующий вопрос робота приходит через секунды, иногда позже. */
const AFTER_REPLY_MS: readonly number[] = [15 * 1000, 90 * 1000];
export const HH_CHATS_SCANNED_EVENT = 'oq:hh-chats-scanned';

/** Долгий проход (до десяти чатов) может пережить интервал: второй рядом не начинается. */
let running: Promise<void> | null = null;

export function runHhChatScanOnce(): Promise<void> {
  running ??= scanOnce().finally(() => {
    running = null;
  });
  return running;
}

async function scanOnce(): Promise<void> {
  // Идущий отклик или вход человека не перебивать.
  if ((await invokeDesktopCommand<boolean>('hh_chat_window_free', {})) !== true) return;
  const { scanHhChatsNow } = await import('../../responses/data/chatForms');
  if (await scanHhChatsNow()) window.dispatchEvent(new Event(HH_CHATS_SCANNED_EVENT));
}

const step = (): void => {
  // Не вышло (нет входа, сеть): следующий проход по расписанию.
  runHhChatScanOnce().catch(() => undefined);
};

export function requestHhChatScan(): void {
  if (isTauriEnvironment()) AFTER_REPLY_MS.forEach((delay) => setTimeout(step, delay));
}

export function startHhChatScanPoller(intervalMs: number = HH_CHAT_SCAN_MS): () => void {
  if (!isTauriEnvironment()) return () => undefined;
  const timer = setInterval(step, intervalMs);
  return () => clearInterval(timer);
}
