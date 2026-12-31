import { consentTitle } from './consentTitle';
import { t } from '../../../../../shared/i18n/t';
import type { ApplyConsentEntry, ApplyConsentResult } from '../../../../../shared/applyConsent';
import { deliveryState } from '../../../../../shared/applicationStage';
import type {
  B640ContactMessageKind,
  B640SentContactMessage,
} from '../../../../../shared/b640ContactMessage';
import type { ApplicationView } from '../../../applications/applicationsApi';
import {
  applicationGotReply,
  applicationReachedStage,
  type SourceBreakdownItem,
} from '../../../applications/pipelineAnalytics';
import type { IconName } from '../../kit';
import { responsePlatform, viaPlatform, type Platform } from './platform';
import { wasSent } from './sentState';
import { longDate, shortDate, type ResponseRow } from './responseRow';

export interface ListedResponse {
  readonly application: ApplicationView;
  readonly row: ResponseRow;
  /** B680: отклик отправлен автооткликом. */
  readonly auto?: boolean;
}

/** Чипы над списком: стадии и «Авто» (B680) — признак автоотклика, он сужает выбранные стадии. */
export type StageChip = 'active' | 'interview' | 'offer' | 'archive' | 'auto';

export const stageChips = (): readonly { readonly id: StageChip; readonly label: string }[] => [
  { id: 'active', label: t('В работе') },
  { id: 'interview', label: t('Интервью') },
  { id: 'offer', label: t('Офферы') },
  { id: 'archive', label: t('Архив') },
  { id: 'auto', label: t('Авто') },
];

/** Отмечает автоотклики по списку сервера (B680). */
export function markAuto(
  items: readonly ListedResponse[],
  autoIds: ReadonlySet<string>,
): readonly ListedResponse[] {
  return items.map((item) => {
    const auto = autoIds.has(item.application.id);
    return { ...item, auto, row: { ...item.row, auto } };
  });
}

function chipOf({ application, row }: ListedResponse): Exclude<StageChip, 'auto'> {
  if (row.shelved) return 'archive';
  switch (application.stage) {
    case 'interview':
      return 'interview';
    case 'offer':
      return 'offer';
    case 'rejected':
    case 'archived':
      return 'archive';
    default:
      return 'active';
  }
}

export function chipCounts(items: readonly ListedResponse[]): Record<StageChip, number> {
  const counts: Record<StageChip, number> = {
    active: 0,
    interview: 0,
    offer: 0,
    archive: 0,
    auto: 0,
  };
  return items.reduce(
    (acc, item) => ({
      ...acc,
      [chipOf(item)]: acc[chipOf(item)] + 1,
      auto: acc.auto + (item.auto ? 1 : 0),
    }),
    counts,
  );
}

export function filterRows(
  items: readonly ListedResponse[],
  chips: readonly StageChip[],
): readonly ListedResponse[] {
  const stages = chips.filter((chip) => chip !== 'auto');
  const autoOnly = chips.includes('auto');
  return items.filter(
    (item) =>
      (!autoOnly || item.auto === true) &&
      (stages.length === 0 ? !item.row.shelved : stages.includes(chipOf(item))),
  );
}

export type SortKey = 'role' | 'company' | 'stage' | 'next' | 'sent';

export interface SortState {
  readonly key: SortKey;
  readonly direction: 'asc' | 'desc';
}

/** Срочность отказа; архив идёт следом. */
const CLOSED_URGENCY = 9;
const REPLY_URGENCY = -2;

export const DEFAULT_SORT: SortState = { key: 'next', direction: 'asc' };

const COLLATOR = new Intl.Collator('ru');

/** Закрытые отклики (действий нет) идут по свежести исхода, а не отправки. */
function closedOrder(a: ListedResponse, b: ListedResponse): number {
  if (a.row.urgency < CLOSED_URGENCY) return 0;
  return b.application.stageChangedAt.localeCompare(a.application.stageChangedAt);
}

const NO_REPLIES: ReadonlySet<string> = new Set();

/** Непрочитанный ответ компании — следующее действие кандидата: выше любых сроков. */
function urgencyOf({ row }: ListedResponse, replied: ReadonlySet<string>): number {
  const answered = row.newMessage !== null || replied.has(row.id);
  return answered && row.urgency < CLOSED_URGENCY ? REPLY_URGENCY : row.urgency;
}

function compare(
  a: ListedResponse,
  b: ListedResponse,
  key: SortKey,
  replied: ReadonlySet<string>,
): number {
  switch (key) {
    case 'role':
      return COLLATOR.compare(a.row.role, b.row.role);
    case 'company':
      return COLLATOR.compare(a.row.company, b.row.company);
    case 'stage':
      return COLLATOR.compare(a.row.tag.label, b.row.tag.label);
    case 'sent':
      return a.row.sentAt - b.row.sentAt;
    default:
      return (
        urgencyOf(a, replied) - urgencyOf(b, replied) ||
        closedOrder(a, b) ||
        b.row.sentAt - a.row.sentAt
      );
  }
}

export function sortRows(
  items: readonly ListedResponse[],
  sort: SortState,
  /** Отклики, ответ по которым пришёл в этот заход: прочтение не переставляет строку. */
  replied: ReadonlySet<string> = NO_REPLIES,
): readonly ListedResponse[] {
  const sign = sort.direction === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => sign * compare(a, b, sort.key, replied));
}

export interface FunnelSummary {
  /** B645: числа воронки — только ручные отклики; автоотклики считаются отдельно. */
  readonly sent: number;
  /** B680: отправлено автооткликами. */
  readonly auto: number;
  /** B645: ответы компаний на автоотклики. */
  readonly autoResponded: number;
  readonly responded: number;
  /** Интервью и офферы — по истории, как строка пути на «Сегодня» (решение CPO 25.11). */
  readonly interview: number;
  readonly offer: number;
  /** Компании, которым можно напомнить о себе. */
  readonly remind: readonly ListedResponse[];
  /** Отправлено и пока без ответа. */
  readonly silent: number;
  /** С какого дня считается воронка: «2 октября». */
  readonly since: string | null;
  readonly sources: readonly SourceBreakdownItem[];
}

function sum(
  items: readonly SourceBreakdownItem[],
  pick: (item: SourceBreakdownItem) => number,
): number {
  return items.reduce((total, item) => total + pick(item), 0);
}

/** Площадка словами кандидата: внутренние коды источников сливаются в «Сайт компании». */
function platformLabel(platform: Platform): string {
  return platform.site ? t('Сайт компании') : platform.label;
}

/** Отклики по площадкам; все числа — по истории, как строка пути на «Сегодня». */
function byPlatform(applications: readonly ApplicationView[]): readonly SourceBreakdownItem[] {
  const groups = new Map<string, readonly ApplicationView[]>();
  for (const application of applications) {
    const label = platformLabel(responsePlatform(application));
    groups.set(label, [...(groups.get(label) ?? []), application]);
  }
  const reached = (items: readonly ApplicationView[], stage: 'interview' | 'offer') =>
    items.filter((item) => applicationReachedStage(item, stage)).length;
  return [...groups]
    .map(([label, items]) => ({
      source: label,
      sourceLabel: label,
      total: items.length,
      responded: items.filter(applicationGotReply).length,
      interview: reached(items, 'interview'),
      offer: reached(items, 'offer'),
    }))
    .sort((a, b) => b.total - a.total);
}

export function funnelSummary(items: readonly ListedResponse[]): FunnelSummary {
  const sentAll = items.filter((item) => wasSent(item.application));
  const autoItems = sentAll.filter((item) => item.auto === true);
  const sentItems = sentAll.filter((item) => item.auto !== true);
  const sources = byPlatform(sentItems.map((item) => item.application));
  const first = sentItems.reduce<number | null>(
    (min, item) => (min === null || item.row.sentAt < min ? item.row.sentAt : min),
    null,
  );
  return {
    sent: sentItems.length,
    auto: autoItems.length,
    autoResponded: autoItems.filter((item) => applicationGotReply(item.application)).length,
    responded: sum(sources, (source) => source.responded),
    interview: sum(sources, (source) => source.interview),
    offer: sum(sources, (source) => source.offer),
    remind: sentItems.filter((item) => item.row.remind),
    silent: sentItems.filter(
      (item) => item.application.stage === 'applied' && item.row.failure === null,
    ).length,
    since: first ? longDate(new Date(first).toISOString()) : null,
    sources,
  };
}

export interface TimelineEvent {
  readonly icon: IconName;
  readonly title: string;
  readonly note: string | null;
  readonly when: string;
  readonly at: number;
  /** B787: согласие, подтверждённое за кандидата; его текст открывается из события. */
  readonly consent?: ApplyConsentEntry;
  /** B963: событие самой отправки: под ним ссылки на ушедшие письмо и резюме. */
  readonly sent?: true;
}

const stageEvents = (): Partial<Record<ApplicationView['stage'], { icon: IconName; title: string }>> => ({
  responded: { icon: 'mail', title: t('Ответ работодателя') },
  interview: { icon: 'mail', title: t('Приглашение на интервью') },
  offer: { icon: 'trophy', title: t('Оффер') },
  rejected: { icon: 'close', title: t('Отказ') },
  archived: { icon: 'down', title: t('В архиве') },
});

/** Подпись события «Что было» о самой стадии. */
export function stageEventTitle(stage: ApplicationView['stage']): string | undefined {
  return stageEvents()[stage]?.title;
}

function event(
  icon: IconName,
  title: string,
  iso: string | null | undefined,
  note: string | null = null,
): TimelineEvent[] {
  const at = iso ? new Date(iso).getTime() : Number.NaN;
  const when = shortDate(iso);
  return Number.isNaN(at) || !when ? [] : [{ icon, title, note, when, at }];
}

/** B698: сообщение, которое кандидат отметил «Отправил», — в «Что было» с именем получателя. */
const messageEventLabels = (): Record<B640ContactMessageKind, { icon: IconName; title: string }> => ({
  known_contact: { icon: 'chat', title: t('Написали знакомому') },
  ask_introduction: { icon: 'handshake', title: t('Попросили представить') },
  recruiter: { icon: 'chat', title: t('Написали рекрутёру') },
});

const messageEvents = (messages: readonly B640SentContactMessage[]): TimelineEvent[] =>
  messages.flatMap((message) => {
    const shown = messageEventLabels()[message.kind];
    return event(shown.icon, shown.title, message.sentAt, message.recipientName);
  });

const consentResults = (): Record<ApplyConsentResult, string> => ({
  sent: t('отклик отправлен'),
  failed: t('отклик не отправлен'),
  unconfirmed: t('отправка не подтверждена'),
});

/** B787: согласия, подтверждённые по поручению кандидата. */
const consentEvents = (consents: readonly ApplyConsentEntry[]): TimelineEvent[] =>
  consents.flatMap((consent) => {
    const last = consent.results.at(-1);
    const note = [consent.host, ...(last ? [consentResults()[last.result]] : [])].join(' · ');
    const title = consentTitle(consent.checkboxText);
    const processing = t('Согласие на обработку данных');
    return event(
      'checkc',
      title === processing ? t('Подтверждено согласие на обработку данных') : title,
      consent.occurredAt,
      note,
    ).map((item) => ({
      ...item,
      consent,
    }));
  });

/**
 * «Что было» по отклику: только события, у которых известна дата. Свежие сверху.
 */
export function timeline(
  application: ApplicationView,
  now: Date = new Date(),
  messages: readonly B640SentContactMessage[] = [],
  consents: readonly ApplyConsentEntry[] = [],
): readonly TimelineEvent[] {
  if (application.stage === 'saved') return consentEvents(consents);
  const via = viaPlatform(responsePlatform(application));
  const receipt = application.deliveryReceipt ?? null;
  const delivery = receipt ? deliveryState('applied', receipt) : null;
  const stage = stageEvents()[application.stage];
  const events = [
    ...event('send', t('Отправлен {via}', { via }), application.appliedAt).map(
      (item): TimelineEvent => ({ ...item, sent: true }),
    ),
    ...(delivery === 'delivered'
      ? event('checkc', t('Доставлен'), application.deliveryReceiptRecordedAt)
      : []),
    ...(delivery === 'failed'
      ? event('warn', t('Не доставлен'), application.deliveryReceiptRecordedAt)
      : []),
    ...(stage ? event(stage.icon, stage.title, application.stageChangedAt) : []),
    ...(application.interviewScheduledAt ?? []).flatMap((iso) =>
      new Date(iso).getTime() <= now.getTime()
        ? event('mic', t('Интервью прошло'), iso)
        : event('calendar', t('Интервью назначено'), iso),
    ),
    ...messageEvents(messages),
    ...consentEvents(consents),
  ];
  return [...events].sort((a, b) => b.at - a.at);
}
