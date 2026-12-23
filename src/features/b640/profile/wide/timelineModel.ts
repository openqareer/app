import { dayMonth } from '../../../../../shared/i18n/dates';
import { t } from '../../../../../shared/i18n/t';
import type {
  ProfileActionItem,
  ProfileHistoryItem,
  ProfileTimelinePage,
} from '../../../resume/profileHistoryApi';

export type TimelineEntry = ProfileHistoryItem | ProfileActionItem;

export const isAction = (entry: TimelineEntry): entry is ProfileActionItem => 'entry' in entry;

export interface TimelineDay {
  readonly key: string;
  /** «Сегодня, 1 декабря» или «30 ноября». */
  readonly label: string;
  readonly entries: readonly TimelineEntry[];
}

/** Дни кандидата в порядке сервера (новые первыми). */
export function timelineDays(
  entries: readonly TimelineEntry[],
  timeZone: string,
  now: Date,
): TimelineDay[] {
  const key = new Intl.DateTimeFormat('en-CA', { timeZone });
  const today = key.format(now);
  const days: TimelineDay[] = [];
  for (const entry of entries) {
    const date = new Date(entry.createdAt);
    const dayKey = Number.isNaN(date.getTime()) ? 'unknown' : key.format(date);
    const last = days.at(-1);
    if (last && last.key === dayKey) {
      days[days.length - 1] = { ...last, entries: [...last.entries, entry] };
      continue;
    }
    const name = dayKey === 'unknown' ? t('Дата неизвестна') : dayMonth(date, 'long', timeZone);
    days.push({
      key: dayKey,
      label: dayKey === today ? t('Сегодня, {name}', { name }) : name,
      entries: [entry],
    });
  }
  return days;
}

/** «28 правок · 14 действий». */
export function timelineCounts(counts: ProfileTimelinePage['counts']): string {
  if (!counts) return '';
  return [
    t('{edits, plural, one {# правка} few {# правки} many {# правок} other {# правки}}', { edits: counts.edits }),
    t('{actions, plural, one {# действие} few {# действия} many {# действий} other {# действия}}', { actions: counts.actions }),
  ].join(' · ');
}
