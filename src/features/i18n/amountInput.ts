/**
 * Сумма из поля без разделителей тысяч: «250 000», «250,000» и «250.000» — одно число.
 * Запятая и точка снимаются только перед ровно тремя цифрами: «250,5» остаётся ошибкой ввода.
 */
export function withoutThousands(text: string): string {
  const compact = text.replace(/\s/gu, '');
  return /^\d{1,3}(?:[.,’']\d{3})+$/u.test(compact) ? compact.replace(/\D/gu, '') : compact;
}
