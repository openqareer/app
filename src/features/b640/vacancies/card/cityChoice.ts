/** B879: записи, чей город человек выбрал сам в этом сеансе; без выбора шапка называет число. */
const chosen = new Set<string>();

export function rememberCity(vacancyId: string): void {
  chosen.add(vacancyId);
}

export function isCityChosen(vacancyId: string): boolean {
  return chosen.has(vacancyId);
}
