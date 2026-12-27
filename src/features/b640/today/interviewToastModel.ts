import { clockTime } from '../../../../shared/i18n/dates';
import { isDateOnlyInstant } from '../../../../shared/interviewDate';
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

function shortDate(at: Date): string {
  const options = { day: 'numeric', month: 'short' } as const;
  return new Intl.DateTimeFormat(interfaceLocale(), options).format(at).replace('.', '');
}

/** «Сегодня, 18:30», «Завтра, 14:00», дальше — «29 дек, 09:00» в часовом поясе устройства. */
export function interviewDayTime(at: Date, now: Date): string {
  const diff = dayDiff(at, now);
  const day = diff === 0 ? t('Сегодня') : diff === 1 ? t('Завтра') : shortDate(at);
  return `${day}, ${clockTime(at)}`;
}

/**
 * B961: время для карточки «Подготовиться к интервью». `null` — времени нет
 * (только дата) или интервью уже началось: «Сегодня, 09:00» днём вводило бы в заблуждение.
 */
export function upcomingInterviewTime(iso: string | undefined, now: Date): string | null {
  if (!iso || isDateOnlyInstant(iso)) return null;
  const at = new Date(iso);
  return at.getTime() > now.getTime() ? interviewDayTime(at, now) : null;
}

function whenText(item: B640Notification, after: boolean, now: Date): string {
  const iso = item.eventAt;
  if (!iso || Number.isNaN(Date.parse(iso))) return '';
  const at = new Date(iso);
  return after ? shortDate(at) : interviewDayTime(at, now);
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
