import { interfaceLocale, t } from '../../../../shared/i18n/t';
import { withoutThousands } from '../../i18n/amountInput';
import { formatGeography, formatSalaryFloor } from '../../career-map/careerConditionsStorage';
import type { SearchConditionsDraft } from '../../career-map/careerScreenTypes';

export type ConditionField = 'geo' | 'salary' | 'format' | 'stop';

export interface ConditionRow {
  readonly field: ConditionField;
  readonly label: string;
  /** `null` — не указано: условие поиск не ограничивает. */
  readonly value: string | null;
  /** «Изменить» или «Указать». */
  readonly action: string;
}

const MAX_SALARY = 100_000_000;

function formatOf(format: SearchConditionsDraft['format']): string | null {
  const parts = [
    format.office ? t('офис') : null,
    format.hybrid ? t('гибрид') : null,
    format.remote ? t('удалённо') : null,
  ].filter((part): part is string => part !== null);
  return parts.length > 0 ? parts.join(', ') : null;
}

function row(field: ConditionField, label: string, value: string | null): ConditionRow {
  return { field, label, value, action: value === null ? t('Указать') : t('Изменить') };
}

/** Четыре строки условий (макет c10): каждое значение правится отдельно. */
export function conditionRows(conditions: SearchConditionsDraft): readonly ConditionRow[] {
  const { amountRubles, currency } = conditions.salaryFrom;
  const salary = formatSalaryFloor(amountRubles, currency);
  const stop = conditions.stopList.map((company) => company.name).join(', ');
  return [
    row('geo', t('География'), formatGeography(conditions.geography.selected)),
    row('salary', t('Зарплата от'), salary ? t('{salary} на руки', { salary }) : null),
    row('format', t('Формат'), formatOf(conditions.format)),
    row('stop', t('Стоп-лист'), stop || null),
  ];
}

const TOO_MUCH = t('Слишком большая сумма');

export type SalaryParse =
  | { readonly ok: true; readonly value: number | null }
  | { readonly ok: false; readonly error: string };

export function parseSalary(text: string): SalaryParse {
  const digits = withoutThousands(text);
  if (digits === '') return { ok: true, value: null };
  if (!/^\d+$/u.test(digits) || Number(digits) === 0) {
    return { ok: false, error: t('Введите сумму цифрами') };
  }
  const value = Number(digits);
  return value > MAX_SALARY ? { ok: false, error: TOO_MUCH } : { ok: true, value };
}

/** Подсказки под суммой на 390 (макет career-conditions#sostoyaniya). */
export function salaryHint(error: string): string {
  return error === TOO_MUCH
    ? t('Слишком большая сумма. Проверьте число нулей')
    : t('Введите сумму цифрами, например 250 000');
}

export function formatSalaryInput(value: number | null): string {
  return value === null ? '' : value.toLocaleString(interfaceLocale()).replace(/\u00A0/gu, ' ');
}

export const SAVED_TEXT = t('Сохранено · подборка обновится');
