/**
 * «Не сейчас» под ответом консультанта: предложение скрывается и в этом разговоре не возвращается.
 * Запоминаем реплики, а не навсегда: хранилище вкладки живёт, пока открыт кабинет.
 */
const KEY = 'oq.consultant.dismissedOffers';

function read(): readonly string[] {
  try {
    const parsed: unknown = JSON.parse(globalThis.sessionStorage?.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function isOfferDismissed(messageId: string): boolean {
  return read().includes(messageId);
}

export function dismissOffer(messageId: string): void {
  if (isOfferDismissed(messageId)) return;
  try {
    globalThis.sessionStorage?.setItem(KEY, JSON.stringify([...read(), messageId].slice(-200)));
  } catch {
    // Хранилище закрыто (приватный режим): предложение скрыто до перерисовки.
  }
}
