import { clockTime } from '../../../../shared/i18n/dates';
import { interfaceLocale, t } from '../../../../shared/i18n/t';
import type { TodayQueueItem } from '../../today/todayApi';
import type { B640Notification, B640NotificationPage } from './b640NotificationsApi';

export interface InterviewToastView {
  readonly ids: readonly string[];
  readonly after: boolean;
  readonly title: string;
  readonly role: string;
  readonly when: string;
  readonly applicationId: string | null;
}

const KINDS: ReadonlySet<string> = new Set(['interview_reminder', 'interview_debrief']);

function dayDiff(at: Date, now: Date): number {
  const day = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate());
  return Math.round((day(at).getTime() - day(now).getTime()) / 86_400_000);
}

function whenText(item: B640Notification, after: boolean, now: Date): string {
  const iso = item.eventAt;
  if (!iso || Number.isNaN(Date.parse(iso))) return '';
  const at = new Date(iso);
  const date = new Intl.DateTimeFormat(interfaceLocale(), {
    day: 'numeric',
    month: 'short',
  }).format(at);
  if (after) return date.replace('.', '');
  const time = clockTime(at);
  const diff = dayDiff(at, now);
  const day = diff === 0 ? t('Сегодня') : diff === 1 ? t('Завтра') : date.replace('.', '');
  return `${day}, ${time}`;
}

interface ShownInterviews {
  readonly queue: readonly Pick<TodayQueueItem, 'kind' | 'applicationId'>[];
  readonly debriefId: string | null;
}

/**
 * Интервью, о которых на «Сегодня» уже есть карточка. Скрытая крестиком тоже считается:
 * напоминание не должно всплывать в ответ на «убрать».
 */
export function shownInterviews({ queue, debriefId }: ShownInterviews): ReadonlySet<string> {
  const upcoming = queue
    .filter((item) => item.kind === 'interview')
    .map((item) => item.applicationId);
  return new Set([...upcoming, debriefId].filter((id): id is string => Boolean(id)));
}

const NONE: ReadonlySet<string> = new Set();

/**
 * Первое непрочитанное напоминание об интервью: «Скоро интервью» или «Как прошло интервью?».
 * `shown` — отклики, чьё интервью уже стоит карточкой на экране: о них не напоминаем.
 */
export function interviewToast(
  page: B640NotificationPage,
  now: Date,
  shown: ReadonlySet<string> = NONE,
): InterviewToastView | null {
  const item = [...page.pinned, ...page.items].find(
    (candidate) =>
      KINDS.has(candidate.kind) &&
      candidate.readAt === null &&
      !(candidate.applicationId && shown.has(candidate.applicationId)),
  );
  if (!item) return null;
  const after = item.kind === 'interview_debrief';
  return {
    ids: [item.id, ...(item.mergedUnreadIds ?? [])],
    after,
    title: after ? t('Как прошло интервью?') : t('Скоро интервью'),
    role: [item.role, item.company].filter(Boolean).join(', '),
    when: whenText(item, after, now),
    applicationId: item.applicationId ?? null,
  };
}
