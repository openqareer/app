import { clockTime } from '../../../../shared/i18n/dates';
import { interfaceLocale, t } from '../../../../shared/i18n/t';
import type { IconName } from '../kit';
import { buildNodePath } from '../routes';
import type {
  B640Notification,
  B640NotificationKind,
  NotificationFilter,
} from './b640NotificationsApi';
import {
  answerAction,
  COMMENT_ACTION,
  notificationWhen,
  type NotificationAction,
} from './notificationsModel';

/** Фильтры ленты N01b по категории события. */
export const FEED_FILTERS: readonly {
  readonly value: NotificationFilter;
  readonly label: string;
}[] = [
  { value: 'all', label: t('Все') },
  { value: 'invitations', label: t('Приглашения') },
  { value: 'responses', label: t('Отклики') },
  { value: 'vacancies', label: t('Вакансии') },
];

/** Разбор своего интервью; отклика у события нет — «Отклики», чужой разбор не открываем. */
export function debriefPath(applicationId: string | null | undefined): string {
  return applicationId ? buildNodePath('i04', { responseId: applicationId }) : buildNodePath('o01');
}

/** Подготовка к своему интервью; отклика нет — «Отклики», а не ближайшее чужое. */
export function prepPath(applicationId: string | null | undefined): string {
  return applicationId ? buildNodePath('i01', { responseId: applicationId }) : buildNodePath('o01');
}

/** Подпись и раздел по виду; `response` — открыть сам отклик. */
const KIND_ACTION: Record<
  B640NotificationKind,
  NotificationAction | { readonly label: string; readonly response: true }
> = {
  interview_invitation: { label: t('Ответить'), response: true },
  offer: { label: t('Ответить'), response: true },
  questionnaire: { label: t('Заполнить'), response: true },
  platform_login_required: { label: t('Подключить'), path: buildNodePath('n03') },
  email_approval: { label: t('Проверить письмо'), path: buildNodePath('o01') },
  post_approval: { label: t('Открыть пост'), path: buildNodePath('a03b') },
  interview_reminder: { label: t('Подготовиться'), path: buildNodePath('o01') },
  new_vacancies_by_role: { label: t('Смотреть вакансии'), path: buildNodePath('s07') },
  employer_opened_letter: { label: t('Открыть отклик'), response: true },
  consultant_edits: { label: t('Посмотреть правки'), path: buildNodePath('p06') },
  footprint_findings: { label: t('Посмотреть находку'), path: buildNodePath('p02') },
  import_completed: { label: t('Открыть профиль'), path: buildNodePath('s01') },
  employer_reply: { label: t('Открыть отклик'), response: true },
  delivery_error: { label: t('Открыть отклик'), response: true },
  post_reminder: { label: t('Открыть пост'), path: buildNodePath('a03b') },
  interview_debrief: { label: t('Разобрать'), path: buildNodePath('o01') },
  subscription_activated: { label: t('Открыть подписку'), path: buildNodePath('t03') },
};

/** События одного интервью: адрес строится по его отклику. */
const INTERVIEW_PATHS: Partial<
  Record<B640NotificationKind, (applicationId: string | null | undefined) => string>
> = { interview_reminder: prepPath, interview_debrief: debriefPath };

const HH_LOGIN_ACTION: NotificationAction = { label: t('Подключить'), path: buildNodePath('n03') };

function isHhLogin(item: B640Notification): boolean {
  return item.kind === 'delivery_error' && item.sourceType === 'hh_session';
}

/** Одно действие события: отклик по его id, иначе раздел кабинета. */
export function feedAction(item: B640Notification): NotificationAction {
  if (item.sourceType === 'linkedin_queue_comment') return COMMENT_ACTION;
  // B704: вход в hh.ru истёк — вход заново в «Подключениях», отклика у события нет.
  if (isHhLogin(item)) return HH_LOGIN_ACTION;
  // B947: вопрос работодателя — сразу к полю ответа отклика.
  if (item.sourceType === 'application_question') return answerAction(item.sourceId);
  const action = KIND_ACTION[item.kind];
  const ofInterview = INTERVIEW_PATHS[item.kind];
  if (ofInterview) return { label: action.label, path: ofInterview(item.applicationId) };
  if (!('response' in action)) return action;
  return item.sourceType === 'application'
    ? { label: action.label, path: buildNodePath('o01c', { responseId: item.sourceId }) }
    : { label: action.label, path: buildNodePath('o01') };
}

function eventLabel(eventAt: string, timeZone?: string): string | null {
  const date = new Date(eventAt);
  if (Number.isNaN(date.getTime())) return null;
  const day = new Intl.DateTimeFormat(interfaceLocale(), {
    day: 'numeric',
    month: 'long',
    timeZone,
  }).format(date);
  const time = clockTime(date, timeZone);
  return `${day}, ${time}`;
}

/** «Роль · 12 ноября, 15:00 · 10:05»: что известно о событии и когда пришло уведомление. */
export function feedSubtitle(item: B640Notification, now: Date, timeZone: string): string {
  return [
    item.role,
    item.eventAt ? eventLabel(item.eventAt, timeZone) : null,
    // B671: время события — само время записи (подборка): дату второй раз не пишем.
    item.eventAt === item.createdAt
      ? null
      : notificationWhen(item.createdAt, now, timeZone) || null,
    item.note ?? null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Действие в блоке «Важно»: по макету n01b у кнопки есть иконка. */
export interface PinnedAction extends NotificationAction {
  readonly icon?: IconName;
}

/**
 * n01b «Важно»: сбой доставки — «Отклик не дошёл · компания · роль» и «Повторить» к письму
 * отклика (там «Отправить ещё раз»); вход на площадку — «Подключить» с иконкой обновления.
 */
export function pinnedTitle(item: B640Notification, timeZone?: string): string {
  const title =
    item.kind === 'delivery_error' && item.sourceType === 'application'
      ? [t('Отклик не дошёл'), item.company].filter(Boolean).join(' · ')
      : item.title;
  // B671: у напоминания об интервью важно и когда оно.
  const when =
    item.kind === 'interview_reminder' && item.eventAt ? eventLabel(item.eventAt, timeZone) : null;
  return [title, item.role, when].filter(Boolean).join(' · ');
}

export function pinnedAction(item: B640Notification): PinnedAction {
  if (item.kind === 'delivery_error' && item.sourceType === 'application') {
    return {
      label: t('Повторить'),
      path: buildNodePath('o02', { responseId: item.sourceId }),
      icon: 'repeat',
    };
  }
  const action = feedAction(item);
  return item.kind === 'platform_login_required' || isHhLogin(item)
    ? { ...action, icon: 'refresh' }
    : action;
}
