/**
 * B911: Paycom из некоторых мест отвечает 200 со страницей отказа вместо карточки. Это не ответ о
 * вакансии: ни «открыта», ни «текста нет», ни повод снимать.
 */
export function isPaycomRefusal(html: string): boolean {
  return (
    /<title>\s*An Error has Occurred\s*<\/title>/i.test(html) &&
    html.includes('Access is not authorized from your current location')
  );
}
