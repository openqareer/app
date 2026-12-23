import { dayMonth, isRussianInterface } from '../../../../shared/i18n/dates';
import { interfaceLocale, t } from '../../../../shared/i18n/t';
import type { CandidateStatusHistoryItem } from '../../../../shared/candidateStatus';

export interface StatusHistoryLine {
  readonly id: string;
  readonly title: string;
  readonly period: string;
}

function range(from: Date, to: Date): string {
  if (!isRussianInterface()) {
    return new Intl.DateTimeFormat(interfaceLocale(), {
      day: 'numeric',
      month: 'long',
    }).formatRange(from, to);
  }
  const start = dayMonth(from);
  const end = dayMonth(to);
  if (start === end) return start;
  const sameMonth = from.getMonth() === to.getMonth() && from.getFullYear() === to.getFullYear();
  if (!sameMonth) return `${start} – ${end}`;
  return `${from.getDate()}–${end}`;
}

/** История приходит от новой смены к старой: прежний статус длился до следующей. */
export function statusHistoryLines(
  history: readonly CandidateStatusHistoryItem[],
): readonly StatusHistoryLine[] {
  return history.map((item, index) => {
    const from = new Date(item.since);
    const next = history[index - 1];
    return {
      id: item.id,
      title: item.title,
      period: next ? range(from, new Date(next.since)) : t('с {from}', { from: dayMonth(from) }),
    };
  });
}
