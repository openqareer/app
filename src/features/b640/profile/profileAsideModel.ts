import type { ResumeVersionSummary } from '../../../../server/domain/resumeVersions';
import { dayMonth } from '../../../../shared/i18n/dates';
import { t } from '../../../../shared/i18n/t';
import { formatGeography, formatSalaryFloor } from '../../career-map/careerConditionsStorage';
import type { SearchConditionsDraft } from '../../career-map/careerScreenTypes';
import { roleLabel } from '../career/roleLabel';
import { buildNodePath } from '../routes';

/** Строка «Под вакансии» открывает свою вакансию; у прежних версий её нет, и открываются «Отклики». */
export function versionPath({ vacancyId }: Pick<ResumeVersionSummary, 'vacancyId'>): string {
  return vacancyId ? buildNodePath('v04', { vacancyId }) : buildNodePath('o01');
}

export interface TermsRow {
  readonly label: string;
  readonly value: string;
}

function formatOf(format: SearchConditionsDraft['format']): string | null {
  const parts = [
    format.remote ? t('удалённо') : null,
    format.hybrid ? t('гибрид') : null,
    format.office ? t('офис') : null,
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? parts.join(` ${t('или')} `) : null;
}

/** Условия поиска (макет s01): без значения условие поиск не ограничивает — строки нет. */
export function termsRows(
  roles: readonly string[],
  conditions: SearchConditionsDraft,
): readonly TermsRow[] {
  const { amountRubles, currency } = conditions.salaryFrom;
  const salary = formatSalaryFloor(amountRubles, currency);
  const rows: readonly (readonly [string, string | null])[] = [
    [
      t('Роль'),
      roles
        .map((role) => role.trim())
        .filter(Boolean)
        .join(', ') || null,
    ],
    [t('Деньги'), salary ? t('от {salary} на руки', { salary }) : null],
    [t('Где'), formatGeography(conditions.geography.selected)],
    [t('Формат'), formatOf(conditions.format)],
  ];
  return rows.flatMap(([label, value]) => (value ? [{ label, value }] : []));
}

/**
 * B645 23.11: роль поиска по-русски, как на «Карьере», — если её назвала платформа (модель или
 * онтология) и русское название есть. Роль из резюме кандидата — его слова: как есть.
 */
export function searchRole(
  roles: { readonly value: readonly string[]; readonly origin: string },
  titlesRu: Readonly<Record<string, string>> = {},
): string | null {
  const role = roles.value[0]?.trim();
  if (!role) return null;
  return roles.origin === 'profile' ? role : roleLabel(role, titlesRu);
}

/** B811: все роли поиска теми же названиями, что и первая. */
export function searchRoles(
  roles: { readonly value: readonly string[]; readonly origin: string },
  titlesRu: Readonly<Record<string, string>> = {},
): readonly string[] {
  return roles.value.flatMap((value) => {
    const label = searchRole({ value: [value], origin: roles.origin }, titlesRu);
    return label ? [label] : [];
  });
}

export function versionDate(iso: string): string | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : dayMonth(date, 'long', 'Europe/Moscow');
}
