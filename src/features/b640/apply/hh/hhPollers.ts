import { startHhAutoApplyPoller } from './hhAutoApplyPoller';
import { startHhChatPoller } from './hhChatPoller';
import { startHhChatScanPoller } from './hhChatScanPoller';
import { startHhRaisePoller } from './hhRaisePoller';

/**
 * Фоновые дела настольного приложения на hh.ru; в браузере не запускаются.
 * B699 — автоподнятие резюме; B795 — ответы и «Открыть сообщение», нажатые с любого устройства;
 * B922 — автоотклики по правилам кандидата; B947 — новые сообщения работодателей.
 */
export function startHhPollers(): () => void {
  const stops = [
    startHhRaisePoller(),
    startHhChatPoller(),
    startHhAutoApplyPoller(),
    startHhChatScanPoller(),
  ];
  return () => stops.forEach((stop) => stop());
}
