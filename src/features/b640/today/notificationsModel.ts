import { clockTime, dayMonth } from '../../../../shared/i18n/dates';
import { t } from '../../../../shared/i18n/t';
import type {
  CandidateNotification,
  NotificationEventKind,
} from '../../notifications/notificationsApi';
import { notificationSourceId } from '../../notifications/notificationPresentation';
import { buildNodePath } from '../routes';

export interface NotificationAction {
  readonly label: string;
  readonly path: string;
}

/** Подпись кнопки и раздел нового кабинета по виду события. */
const KIND_ACTION: Record<NotificationEventKind, NotificationAction> = {
  email_approval: { label: t('Проверить письмо'), path: buildNodePath('o01') },
  post_approval: { label: t('Открыть пост'), path: buildNodePath('a03b') },
  interview_reminder: { label: t('Подготовиться'), path: buildNodePath('o01') },
  new_vacancies_by_role: { label: t('Смотреть вакансии'), path: buildNodePath('s07') },
  employer_opened_letter: { label: t('Открыть отклик'), path: buildNodePath('o01') },
  consultant_edits: { label: t('Посмотреть правки'), path: buildNodePath('p06') },
  footprint_findings: { label: t('Посмотреть находку'), path: buildNodePath('p02') },
  import_completed: { label: t('Открыть профиль'), path: buildNodePath('s01') },
  employer_reply: { label: t('Открыть отклик'), path: buildNodePath('o01') },
  delivery_error: { label: t('Открыть отклик'), path: buildNodePath('o01') },
  post_reminder: { label: t('Открыть пост'), path: buildNodePath('a03b') },
  // Прежняя лента не знает отклик интервью (и выше тоже): «Отклики», а не чужое интервью.
  interview_debrief: { label: t('Разобрать'), path: buildNodePath('o01') },
  subscription_activated: { label: t('Открыть подписку'), path: buildNodePath('t03') },
};

const HH_LOGIN_ACTION: NotificationAction = { label: t('Войти снова'), path: buildNodePath('n03') };

export const COMMENT_ACTION: NotificationAction = {
  label: t('Открыть комментарий'),
  path: buildNodePath('a05'),
};

export function answerAction(applicationId: string): NotificationAction {
  const path = buildNodePath('o02', { responseId: applicationId });
  return { label: t('Ответить'), path: `${path}?step=chat` };
}

/** Куда ведёт кнопка события. Ответ работодателя знает свой отклик, истёкший вход hh.ru — «Подключения». */
export function notificationAction(item: CandidateNotification): NotificationAction {
  if (item.source === 'hh_session') return HH_LOGIN_ACTION;
  if (item.source === 'linkedin_queue_comment') return COMMENT_ACTION;
  const questionId = item.source === 'application_question' ? notificationSourceId(item) : null;
  if (questionId) return answerAction(questionId);
  const base = KIND_ACTION[item.kind];
  const sourceId = item.kind === 'employer_reply' ? notificationSourceId(item) : null;
  return sourceId ? { ...base, path: buildNodePath('o01c', { responseId: sourceId }) } : base;
}

function dayKey(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(date);
}

function isSameDay(createdAt: string, now: Date, timeZone: string): boolean {
  const date = new Date(createdAt);
  return !Number.isNaN(date.getTime()) && dayKey(date, timeZone) === dayKey(now, timeZone);
}

export interface NotificationGroups<T> {
  readonly today: readonly T[];
  readonly earlier: readonly T[];
}

export function groupNotifications<T extends { readonly createdAt: string }>(
  items: readonly T[],
  now: Date,
  timeZone: string,
): NotificationGroups<T> {
  return {
    today: items.filter((item) => isSameDay(item.createdAt, now, timeZone)),
    earlier: items.filter((item) => !isSameDay(item.createdAt, now, timeZone)),
  };
}

/** «10:30» у сегодняшнего события, «10 ноября» у прежнего. */
export function notificationWhen(createdAt: string, now: Date, timeZone: string): string {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return '';
  return isSameDay(createdAt, now, timeZone)
    ? clockTime(date, timeZone)
    : dayMonth(date, 'long', timeZone);
}

export function unreadHeading(unreadCount: number): string {
  return unreadCount > 0
    ? t('{unreadCount, plural, one {# новое} few {# новых} many {# новых} other {# новых}}', {
        unreadCount,
      })
    : t('Новых нет');
}
