/** Ширина полосы шагами по 5 %: атрибут `style` в кабинете запрещён. */
export function meterStep(value: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((value / total) * 20) * 5));
}
