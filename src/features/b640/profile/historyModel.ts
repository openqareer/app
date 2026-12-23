import { dayMonth } from '../../../../shared/i18n/dates';
import { t } from '../../../../shared/i18n/t';
import { placeLabel } from '../../i18n/placeLabel';
import type { ProfileHistoryItem } from '../../resume/profileHistoryApi';

export function historyHeading(total: number): string {
  return total > 0
    ? t('{total, plural, one {# правка профиля} few {# правки профиля} many {# правок профиля} other {# правки профиля}}', { total })
    : t('Правок пока нет');
}

/** Разделы журнала вне профиля: статус, фото и доход правят на своих экранах. */
const OWN_SCREEN_SECTIONS: ReadonlySet<string> = new Set(['status', 'photo', 'income']);

/**
 * «Отменить» есть у неотменённой правки профиля. У статуса, дохода и фото —
 * только когда сервер подтверждает, что прежнее значение можно вернуть.
 */
export function canRevert(entry: ProfileHistoryItem): boolean {
  if (entry.revertedAt !== null) return false;
  return entry.revertable ?? !OWN_SCREEN_SECTIONS.has(entry.section);
}

/**
 * «Вернуть» есть у отменённой правки значения профиля: её можно применить снова.
 * У статуса — только когда это подтверждает сервер.
 */
export function canReapply(entry: ProfileHistoryItem): boolean {
  if (entry.revertedAt === null) return false;
  return entry.reappliable ?? (entry.kind === 'value' && !OWN_SCREEN_SECTIONS.has(entry.section));
}

export interface HistoryRow {
  readonly id: string;
  readonly what: string;
  readonly was: string;
  readonly now: string;
  readonly reverted: boolean;
  readonly revertable: boolean;
  readonly reappliable: boolean;
  /** Пакет правок (B930): что внесено, по строкам. */
  readonly packageLines?: ProfileHistoryItem['packageLines'];
}

export interface HistoryDay {
  readonly key: string;
  /** «12 ноября». */
  readonly label: string;
  readonly rows: readonly HistoryRow[];
}

export function rowOf(entry: ProfileHistoryItem): HistoryRow {
  const value = (text: string) => (entry.label === t('Город') ? placeLabel(text) : text);
  const { packageLines } = entry;
  return {
    id: entry.id,
    ...(packageLines ? { packageLines } : {}),
    what: entry.label,
    was: value(entry.previousText.trim()) || '—',
    now: value(entry.appliedText.trim()) || '—',
    reverted: entry.revertedAt !== null,
    revertable: canRevert(entry),
    reappliable: canReapply(entry),
  };
}

/** Правки по дням кандидата в том порядке, в каком их отдал сервер (новые первыми). */
export function historyDays(
  entries: readonly ProfileHistoryItem[],
  timeZone: string,
): HistoryDay[] {
  const key = new Intl.DateTimeFormat('en-CA', { timeZone });
  const days: HistoryDay[] = [];
  for (const entry of entries) {
    const date = new Date(entry.createdAt);
    const dayKey = Number.isNaN(date.getTime()) ? 'unknown' : key.format(date);
    const last = days.at(-1);
    if (last && last.key === dayKey) {
      days[days.length - 1] = { ...last, rows: [...last.rows, rowOf(entry)] };
    } else {
      days.push({
        key: dayKey,
        label: dayKey === 'unknown' ? t('Дата неизвестна') : dayMonth(date, 'long', timeZone),
        rows: [rowOf(entry)],
      });
    }
  }
  return days;
}
