import { t } from '../../../../shared/i18n/t';
import { conditionRows } from './conditionsModel';

const SUMMARY_FIELDS = ['geo', 'salary', 'format'] as const;

/** «Москва и удалённо · от 250 000 ₽ · гибрид»: заданные условия одной строкой. */
export function summaryText(conditions: Parameters<typeof conditionRows>[0]): string {
  const parts = conditionRows(conditions)
    .filter((row) => SUMMARY_FIELDS.some((field) => field === row.field) && row.value !== null)
    .map((row) => row.value);
  return parts.length > 0 ? parts.join(' · ') : t('Условия не заданы');
}
