/**
 * B911: пропажа из списка Oracle не доказывает, что вакансия закрыта. 24.12 из 75 пропавших у пяти
 * открывалась карточка: переехали в другой раздел сайта или скрыты из списка. Поэтому чтение таких
 * досок только дополняет срез; закрытую снимает проверка самой карточки.
 */
const CLOSED_ONLY_BY_CARD = /^(?:ats|src-fh)-oracle-/;

export function keepsAbsent(sourceId: string): boolean {
  return CLOSED_ONLY_BY_CARD.test(sourceId);
}
