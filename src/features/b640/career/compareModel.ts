import { t } from '../../../../shared/i18n/t';
import type { RoleRow } from './rolesModel';
import { roleKey } from './useRolePick';

/** Отмечены роли поиска; если их нет среди строк — первая. */
export function initialPick(rows: readonly RoleRow[]): readonly string[] {
  const search = rows.filter((row) => row.origin === 'search').map((row) => row.title);
  const first = rows[0];
  return search.length > 0 ? search : first ? [first.title] : [];
}

/** Строка с наибольшим значением, строго больше `floor`; уже занятые пропускаются. */
function top(
  rows: readonly RoleRow[],
  value: (row: RoleRow) => number,
  floor: number,
  taken: readonly (string | undefined)[],
): RoleRow | undefined {
  return rows
    .filter((row) => !taken.includes(roleKey(row.title)) && value(row) > floor)
    .sort((a, b) => value(b) - value(a))[0];
}

/** Бейджи макета G11 в порядке строк; бейдж стоит только там, где его подтверждают данные. */
export function roleBadges(rows: readonly RoleRow[]): readonly (string | null)[] {
  const closest = top(rows, (row) => row.confirmedNames.length, 0, []);
  const keyOf = (row: RoleRow | undefined) => (row ? roleKey(row.title) : undefined);
  // Неизвестное значение не ноль: сравнивать можно только два известных.
  const pay = (row: RoleRow) => row.wageMax ?? -Infinity;
  const count = (row: RoleRow) => row.vacancies ?? -Infinity;
  const richer = top(rows, pay, closest?.wageMax ?? Infinity, [keyOf(closest)]);
  const wider = top(rows, count, closest?.vacancies ?? Infinity, [keyOf(closest), keyOf(richer)]);
  return rows.map((row) => {
    if (row === closest) return t('Ближе всего к вашему опыту');
    if (row === richer) return t('Выше зарплата');
    return row === wider ? t('Больше вакансий') : null;
  });
}
