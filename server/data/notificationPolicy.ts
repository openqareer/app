import { BILLING_PLANS, isPaidPlanId } from '../billing/billingPlans';
import { t } from '../../shared/i18n/t';
export type NotificationEventKind =
  | 'email_approval'
  | 'post_approval'
  | 'interview_reminder'
  | 'new_vacancies_by_role'
  | 'employer_opened_letter'
  | 'consultant_edits'
  | 'footprint_findings'
  | 'import_completed'
  | 'employer_reply'
  | 'delivery_error'
  /** B695: наступило время поста из очереди LinkedIn. */
  | 'post_reminder'
  /** B817: через несколько часов после интервью — «Как прошло?» и разбор. */
  | 'interview_debrief'
  /** B967: оплата прошла, подписка подключена; `sourceId` — тариф. */
  | 'subscription_activated';

export type NotificationPreferenceKey =
  | 'ev-reply'
  | 'ev-reminder'
  | 'ev-approval'
  | 'ev-delivery-error'
  | 'ev-target-company'
  | 'ev-weekly-digest';

export interface NotificationPreference {
  readonly key: NotificationPreferenceKey;
  readonly app: boolean;
  readonly email: boolean;
  readonly telegram: boolean;
}

export interface NotificationPreferenceChannels {
  readonly app: boolean;
  readonly email: boolean;
  readonly telegram?: boolean;
}

export interface NotificationEventInput {
  readonly idempotencyKey: string;
  readonly kind: NotificationEventKind;
  readonly sourceType: string;
  readonly sourceId: string;
  readonly createdAt?: string;
  /** B671: ответ работодателя — приглашение или оффер; доставка идёт по ключу «Приглашения», если он сохранён. */
  readonly invitation?: boolean;
  /** B731: когда отправить по каналам (напоминание за сутки); прошедшее время — не отправлять. */
  readonly deliverAt?: string;
}

export interface NotificationItem {
  readonly id: string;
  readonly kind: NotificationEventKind;
  readonly title: string;
  readonly createdAt: string;
  readonly readAt: string | null;
  readonly action: { readonly label: string; readonly href: string };
  /** B690: только у уведомлений о входе в площадку; у остальных поля нет. */
  readonly source?: 
    | typeof HH_SESSION_SOURCE
    | typeof LINKEDIN_COMMENT_SOURCE
    | typeof EMPLOYER_QUESTION_SOURCE;
}

export interface NotificationPage {
  readonly items: readonly NotificationItem[];
  readonly unreadCount: number;
  readonly nextCursor: string | null;
}

export const DEFAULT_NOTIFICATION_PREFERENCES: readonly NotificationPreference[] = [
  { key: 'ev-reply', app: true, email: true, telegram: true },
  { key: 'ev-reminder', app: true, email: false, telegram: true },
  { key: 'ev-approval', app: true, email: false, telegram: false },
  { key: 'ev-delivery-error', app: true, email: true, telegram: true },
  { key: 'ev-target-company', app: true, email: false, telegram: false },
  { key: 'ev-weekly-digest', app: true, email: true, telegram: false },
];

const eventPresentation = (): Record<NotificationEventKind, { title: string; action: string; view: string }> => ({
  email_approval: { title: t('Письмо ждёт одобрения'), action: t('Открыть письмо'), view: 'profile' },
  post_approval: { title: t('Пост ждёт одобрения'), action: t('Открыть пост'), view: 'profile' },
  interview_reminder: { title: t('Скоро интервью'), action: t('Напомнить за день'), view: 'responses' },
  new_vacancies_by_role: { title: t('Новые вакансии по вашей роли'), action: t('Смотреть вакансии'), view: 'opportunities' },
  employer_opened_letter: { title: t('Работодатель открыл письмо'), action: t('Открыть отклик'), view: 'responses' },
  consultant_edits: { title: t('ИИ-консультант предложил правки'), action: t('Посмотреть правки'), view: 'profile' },
  footprint_findings: { title: t('Есть находки для проверки'), action: t('Подтвердить находки'), view: 'profile' },
  import_completed: { title: t('Импорт профиля завершён'), action: t('Открыть профиль'), view: 'profile' },
  employer_reply: { title: t('Есть ответ работодателя'), action: t('Напомнить рекрутеру'), view: 'responses' },
  delivery_error: { title: t('Отклик не доставлен'), action: t('Открыть отклик'), view: 'responses' },
  post_reminder: { title: t('Пора опубликовать пост'), action: t('Открыть пост'), view: 'profile' },
  interview_debrief: { title: t('Как прошло интервью?'), action: t('Разобрать'), view: 'responses' },
  // Заголовок с тарифом и свой адрес — в `presentNotification`.
  subscription_activated: { title: t('Подписка подключена'), action: t('Открыть подписку'), view: 'profile' },
});

const EVENT_PREFERENCE: Record<NotificationEventKind, NotificationPreferenceKey | null> = {
  email_approval: 'ev-approval',
  post_approval: 'ev-approval',
  interview_reminder: 'ev-reminder',
  new_vacancies_by_role: 'ev-target-company',
  employer_opened_letter: 'ev-reply',
  consultant_edits: 'ev-weekly-digest',
  footprint_findings: 'ev-weekly-digest',
  import_completed: 'ev-weekly-digest',
  employer_reply: 'ev-reply',
  delivery_error: 'ev-delivery-error',
  post_reminder: 'ev-reminder',
  interview_debrief: 'ev-reminder',
  // Своего переключателя нет: в кабинете всегда, наружу — по каналу, включённому хотя бы для одного события.
  subscription_activated: null,
};

export function notificationPreferenceKey(kind: NotificationEventKind): NotificationPreferenceKey | null {
  return EVENT_PREFERENCE[kind];
}

/** B690: источник уведомления «вход в hh.ru истёк»; вид — `delivery_error`, подача — своя. */
export const HH_SESSION_SOURCE = 'hh_session';

/**
 * B947: вопрос работодателя в чате отклика. Вид — `employer_reply` (тот же канал и настройки),
 * заголовок и действие свои; `sourceId` — id отклика.
 */
export const EMPLOYER_QUESTION_SOURCE = 'application_question';

export const BILLING_PATH = '/app/account/billing';

/** B695: напоминание о посте ведёт в очередь постов нового кабинета (a03b). */
export const LINKEDIN_POSTS_PATH = '/app/profile/linkedin/posts';

/** B695: источник напоминания о комментарии; вид — `post_reminder`, ведёт в ленту (a05). */
export const LINKEDIN_COMMENT_SOURCE = 'linkedin_queue_comment';
export const LINKEDIN_FEED_PATH = '/app/profile/linkedin/feed';

/** B967: тариф в заголовке, действие — в «Подписка и оплата». */
function subscriptionView(planId: string, presentation: { title: string; action: string }) {
  const plan = isPaidPlanId(planId) ? BILLING_PLANS[planId].name : null;
  return {
    title: plan ? t('Подписка {plan} подключена', { plan }) : presentation.title,
    action: { label: presentation.action, href: BILLING_PATH },
  };
}

export function presentNotification(
  input: {
    readonly id: string;
    readonly kind: NotificationEventKind;
    readonly createdAt: string;
    readonly readAt: string | null;
    readonly sourceId: string;
    readonly sourceType?: string;
  },
): NotificationItem {
  const base = { id: input.id, kind: input.kind, createdAt: input.createdAt, readAt: input.readAt };
  if (input.sourceType === HH_SESSION_SOURCE) {
    return {
      ...base,
      title: t('Вход в hh.ru истёк'),
      action: { label: t('Войти снова'), href: '/app/account/connections' },
      source: HH_SESSION_SOURCE,
    };
  }
  if (input.sourceType === EMPLOYER_QUESTION_SOURCE) {
    const id = encodeURIComponent(input.sourceId);
    const query = new URLSearchParams({ step: 'chat', notificationSource: input.sourceId });
    return {
      ...base,
      title: t('Работодатель задал вопрос'),
      action: { label: t('Ответить'), href: `/app/responses/${id}/letter?${query.toString()}` },
      source: EMPLOYER_QUESTION_SOURCE,
    };
  }
  if (input.sourceType === LINKEDIN_COMMENT_SOURCE) {
    return {
      ...base,
      title: t('Пора оставить комментарий'),
      action: { label: t('Открыть комментарий'), href: LINKEDIN_FEED_PATH },
      source: LINKEDIN_COMMENT_SOURCE,
    };
  }
  const presentation = eventPresentation()[input.kind];
  if (input.kind === 'subscription_activated') {
    return { ...base, ...subscriptionView(input.sourceId, presentation) };
  }
  if (input.kind === 'post_reminder') {
    return { ...base, title: presentation.title, action: { label: presentation.action, href: LINKEDIN_POSTS_PATH } };
  }
  const href = new URLSearchParams({ view: presentation.view, notificationSource: input.sourceId });
  return { ...base, title: presentation.title, action: { label: presentation.action, href: `/app?${href.toString()}` } };
}
