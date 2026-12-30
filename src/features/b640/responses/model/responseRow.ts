import { clockTime, dayMonth, isRussianInterface } from '../../../../../shared/i18n/dates';
import { interfaceLocale, t } from '../../../../../shared/i18n/t';
import { isDeadDrop, type AutoApplyDrop, type AutoApplyDropReason } from '../../../../../shared/autoApplyDrop';
import { namedEmployer } from '../../../../../shared/employerName';
import { applicationReachedStage } from '../../../applications/pipelineAnalytics';
import { wasSent } from './sentState';
import { responsePlatform } from './platform';
import { deliveryState } from '../../../../../shared/applicationStage';
import type { ApplicationView } from '../../../applications/applicationsApi';
import { manualApplyReasonText, type ManualApplyItem } from '../../../../../shared/manualApply';
import type { IconName } from '../../kit';
import type { ApplicationChatMark } from '../../../../../shared/applicationChat';
import type { HhChatQuestionnaireMark } from '../../../../../shared/hhChatQuestionnaire';

/** Цвет метки стадии: класс `.tag` макета. */
export type TagTone = '' | 'ok' | 'part' | 'miss' | 'idle';

export interface ResponseTag {
  readonly tone: TagTone;
  readonly label: string;
}

/** Кнопка строки: куда ведёт — письмо (o02), оффер (o06a) или раскрытый отклик к разбору (o01c). */
export interface ResponseRowAction {
  readonly kind: 'letter' | 'offer' | 'debrief';
  readonly label: string;
  readonly short: string;
  readonly icon: IconName;
  /** Шаг отклика, к которому ведёт кнопка. */
  readonly step?: 'resume' | 'letter' | 'form' | 'send' | 'chat';
}

export interface ResponseRow {
  readonly id: string;
  readonly role: string;
  readonly company: string;
  /** Настоящее имя компании; `null` — не названа, в `company` стоит замена для таблицы. */
  readonly employer: string | null;
  readonly tag: ResponseTag;
  /** «Что дальше»: один шаг простыми словами. */
  readonly next: string;
  /** Последнее событие с датой: «приглашение 10.11». */
  readonly event: string;
  /** Столбец «Отклик»: дата отправки или «черновик». */
  readonly sent: string;
  /** Дата в ячейке на 390: день отправки, у неотправленного — день последнего события. */
  readonly date: string | null;
  readonly action: ResponseRowAction | null;
  /** Ход за кандидатом. */
  readonly yours: boolean;
  /** Компания молчит дольше срока: можно напомнить о себе. */
  readonly remind: boolean;
  /** Причина, по которой отклик не доставлен. */
  readonly failure: string | null;
  /** B795: работодатель написал; дата («8 дек.») или пустая строка, если её не знаем. */
  readonly newMessage: string | null;
  /** Порядок «по сроку действия»: меньше — выше. */
  readonly urgency: number;
  /** Отклик ушёл автооткликом: метка «авто» у должности. */
  readonly auto?: boolean;
  /** Автоотклик снят без отправки (B997): ответа по нему не будет. */
  readonly dropped?: boolean;
  /** Откликаться некуда: строка только в «Архиве» (B997). */
  readonly shelved?: boolean;
  readonly sentAt: number;
}

/** «марта», «мая», «июня», «июля» в русской строке не сокращаются. */
const UNCUT_MONTHS: ReadonlySet<number> = new Set([2, 4, 5, 6]);

function parse(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** «4 нояб.» */
export function shortDate(value: string | null | undefined): string | null {
  const date = parse(value);
  if (!date) return null;
  return dayMonth(
    date,
    isRussianInterface() && UNCUT_MONTHS.has(date.getMonth()) ? 'long' : 'short',
  );
}

/** «14 ноября» */
export function longDate(value: string | null | undefined): string | null {
  const date = parse(value);
  return date ? dayMonth(date) : null;
}

/** «19 ноября 2026, 13:00» в часовом поясе кандидата. */
export function dateTime(value: string | null | undefined): string | null {
  const date = parse(value);
  if (!date) return null;
  const day = isRussianInterface()
    ? `${dayMonth(date)} ${date.getFullYear()}`
    : new Intl.DateTimeFormat(interfaceLocale(), {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(date);
  return `${day}, ${clockTime(date)}`;
}

/** «3.11» */
export function dotDate(value: string | null | undefined): string | null {
  const date = parse(value);
  if (!date) return null;
  if (!isRussianInterface()) return dayMonth(date, 'short');
  return `${date.getDate()}.${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function pluralRu(count: number, forms: readonly [string, string, string]): string {
  const mod100 = Math.abs(count) % 100;
  const mod10 = mod100 % 10;
  if (mod100 > 10 && mod100 < 20) return forms[2];
  if (mod10 === 1) return forms[0];
  if (mod10 >= 2 && mod10 <= 4) return forms[1];
  return forms[2];
}

function unanswered(count: number): string {
  return t(
    '{count, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}} без ответа',
    { count },
  );
}

function withDate(label: string, date: string | null): string {
  return date ? `${label} ${date}` : label;
}

function failureReason(application: ApplicationView): string | null {
  if (application.stage !== 'applied') return null;
  const receipt = application.deliveryReceipt ?? null;
  if (deliveryState('applied', receipt) !== 'failed') return null;
  const reason = (receipt?.value ?? '').replace(/^\s*не доставлен[оа]?\s*[:.·]?\s*/iu, '').trim();
  return reason || t('причина не указана');
}

function lastPastInterview(application: ApplicationView, now: Date): string | null {
  const past = (application.interviewScheduledAt ?? [])
    .filter((value) => (parse(value)?.getTime() ?? Infinity) <= now.getTime())
    .sort();
  return past.length > 0 ? past[past.length - 1] : null;
}

type Face = Pick<ResponseRow, 'tag' | 'next' | 'event' | 'action' | 'yours' | 'remind' | 'urgency' | 'dropped' | 'shelved'>;

const LETTER_ACTION: ResponseRowAction = {
  kind: 'letter',
  label: t('Проверить письмо'),
  short: t('Проверить'),
  icon: 'file',
};
/** B955: резюме отклика разошлось с профилем, кандидат одобряет новое. */
const RESUME_ACTION: ResponseRowAction = {
  kind: 'letter',
  label: t('Проверить'),
  short: t('Проверить'),
  icon: 'file',
  step: 'resume',
};
/** Письмо одобрено, отклик не отправлен (B723): к шагу отправки на странице письма. */
const SEND_ACTION: ResponseRowAction = {
  kind: 'letter',
  label: t('Отправить'),
  short: t('Отправить'),
  icon: 'send',
};
const RESEND_ACTION: ResponseRowAction = {
  kind: 'letter',
  label: t('Отправить ещё раз'),
  short: t('Повторить'),
  icon: 'send',
};
// Макет o01c: прошедшее интервью — «Разобрать запись», кнопка раскрывает отклик.
const DEBRIEF_ACTION: ResponseRowAction = {
  kind: 'debrief',
  label: t('Разобрать запись'),
  short: t('Разобрать'),
  icon: 'play',
};
const OFFER_ACTION: ResponseRowAction = {
  kind: 'offer',
  label: t('Ответить на оффер'),
  short: t('Ответить'),
  icon: 'send',
};

function appliedFace(application: ApplicationView, failure: string | null): Face {
  if (failure) {
    return {
      tag: { tone: 'miss', label: t('не доставлен') },
      next: t('Отправьте ещё раз'),
      event: withDate(t('не доставлен'), dotDate(application.deliveryReceiptRecordedAt)),
      action: RESEND_ACTION,
      yours: true,
      remind: false,
      urgency: 1,
    };
  }
  const urgency = application.followUp?.urgency;
  const sentEvent = withDate(
    application.deliveryReceipt ? t('доставлен') : t('отправлен'),
    dotDate(application.deliveryReceiptRecordedAt ?? application.appliedAt),
  );
  if (urgency === 'stale') {
    return {
      tag: { tone: '', label: t('без ответа') },
      next: t('Без ответа'),
      event: sentEvent,
      action: null,
      yours: false,
      remind: false,
      urgency: 7,
    };
  }
  if (urgency === 'due' || urgency === 'overdue') {
    const days = application.followUp?.daysSinceContact ?? 0;
    return {
      tag: { tone: '', label: t('молчат {days} дн.', { days }) },
      next: t('Письмо-напоминание готово'),
      event: sentEvent,
      action: null,
      yours: true,
      remind: true,
      urgency: 4,
    };
  }
  return {
    tag: { tone: '', label: application.deliveryReceipt ? t('доставлен') : t('отправлен') },
    next: t('Ждём ответа'),
    event: sentEvent,
    action: null,
    yours: false,
    remind: false,
    urgency: 6,
  };
}

function interviewFace(application: ApplicationView, now: Date): Face {
  const upcoming = application.nearestInterview;
  const invited = withDate(t('приглашение'), dotDate(application.stageChangedAt));
  if (upcoming?.scheduledAt && (parse(upcoming.scheduledAt)?.getTime() ?? 0) > now.getTime()) {
    const ready = upcoming.prepStatus === 'ready';
    return {
      tag: { tone: '', label: withDate(t('интервью'), shortDate(upcoming.scheduledAt)) },
      next: ready ? t('Подготовка готова') : t('Подготовьтесь к интервью'),
      event: invited,
      action: null,
      yours: !ready,
      remind: false,
      urgency: 3,
    };
  }
  const past = lastPastInterview(application, now);
  if (past) {
    return {
      tag: { tone: 'ok', label: t('интервью прошло') },
      next: t('Разобрать запись'),
      event: withDate(t('интервью'), dotDate(past)),
      action: DEBRIEF_ACTION,
      yours: true,
      remind: false,
      urgency: 2,
    };
  }
  return {
    tag: { tone: '', label: t('интервью') },
    next: t('Уточните дату интервью'),
    event: invited,
    action: null,
    yours: true,
    remind: false,
    urgency: 3,
  };
}

/** Чем кончился закрытый отклик: по истории, а не по одной отметке «в архиве» (B801). */
function closedOutcome(application: ApplicationView): string {
  if (!wasSent(application)) return t('Не отправлен');
  if (applicationReachedStage(application, 'rejected')) return t('Отказ получен');
  if (applicationReachedStage(application, 'offer')) return t('Был оффер');
  if (
    applicationReachedStage(application, 'interview') ||
    (application.interviewScheduledAt ?? []).length > 0
  ) {
    return t('Было интервью');
  }
  return applicationReachedStage(application, 'responded')
    ? t('Компания ответила')
    : t('Без ответа');
}

function closedFace(application: ApplicationView): Face {
  const closed = application.archiveReason === 'vacancy_closed';
  const base = { action: null, yours: false, remind: false, urgency: 9 } as const;
  if (application.stage === 'rejected') {
    return {
      ...base,
      tag: { tone: '', label: t('отказ') },
      next: t('Отказ получен'),
      event: withDate(t('отказ'), dotDate(application.stageChangedAt)),
    };
  }
  return {
    ...base,
    urgency: closed ? 9.1 : 9.2,
    tag: closed ? { tone: 'idle', label: t('вакансия закрыта') } : { tone: '', label: t('в архиве') },
    next: closedOutcome(application),
    event: withDate(closed ? t('закрыта') : t('в архиве'), dotDate(application.stageChangedAt)),
  };
}

/** Колонка «Отправлен» у неотправленного: черновик или одобренное письмо (B723). */
function savedLabel(application: ApplicationView): string | null {
  if (application.stage === 'archived' && !wasSent(application)) return t('не отправлен');
  if (application.stage !== 'saved') return null;
  return application.materials.coverLetter ? t('не отправлен') : t('черновик');
}

/** День события неотправленного отклика: тот же, что в «что дальше». */
function unsentAt(application: ApplicationView, marks: RowMarks): string | null {
  if (application.stage === 'archived') return application.stageChangedAt;
  if (marks.manual) return marks.manual.createdAt;
  return marks.drop?.at ?? application.updatedAt;
}

/** Вакансия с сайта компании; без источника площадку не называем. */
function sentOnSite(application: ApplicationView): boolean {
  return Boolean(application.vacancy?.source) && responsePlatform(application).site;
}

/**
 * Письмо привязывается к отклику только одобрением (B717/B723): это уже не черновик,
 * следующий шаг — отправить, как на «Сегодня».
 */
function approvedFace(application: ApplicationView): Face {
  return {
    tag: { tone: 'part', label: t('письмо одобрено') },
    next: sentOnSite(application) ? t('Отправьте на сайте компании') : t('Отправьте отклик'),
    event: withDate(t('письмо одобрено'), dotDate(application.updatedAt)),
    action: SEND_ACTION,
    yours: true,
    remind: false,
    urgency: 0,
  };
}

/** Отклик, который кандидат отправляет сам (B787): готовим, нужен ответ, письма нет или можно отправлять. */
function manualFace(item: ManualApplyItem): Face {
  const reason = manualApplyReasonText(item.reason, item.host);
  const base = {
    event: withDate(t('в очереди с'), dotDate(item.createdAt)),
    yours: true,
    remind: false,
    urgency: 0,
  };
  if (item.state === 'preparing') {
    return {
      ...base,
      tag: { tone: '', label: t('готовим') },
      next: reason,
      action: null,
      yours: false,
    };
  }
  if (item.state === 'needs_answer') {
    return {
      ...base,
      tag: { tone: 'part', label: t('нужен ответ') },
      next: unanswered(item.missingAnswers),
      action: {
        kind: 'letter',
        label: t('Заполнить'),
        short: t('Заполнить'),
        icon: 'edit',
        step: 'form',
      },
    };
  }
  // B965: письмо соберётся, когда кандидат откроет отклик; до этого он не готов.
  if (item.letter === null) {
    return {
      ...base,
      tag: { tone: 'part', label: t('черновик') },
      next: t('Проверьте и отправьте'),
      action: { ...LETTER_ACTION, step: 'letter' },
    };
  }
  return {
    ...base,
    tag: { tone: 'part', label: t('готово') },
    next: reason,
    action: { ...SEND_ACTION, step: 'send' },
  };
}

function dropText(reason: AutoApplyDropReason): string {
  switch (reason) {
    case 'vacancy_closed':
      return t('Вакансия закрыта, отклик не отправлен');
    case 'vacancy_not_found':
      return t('Вакансия не найдена, отклик не отправлен');
    case 'place_unknown':
      return t('Не удалось определить город вакансии, отклик не отправлен');
    case 'work_right':
      return t('Право на работу в этой стране не указано, отклик не отправлен');
    case 'external_apply':
      return t('Откликнуться можно только на сайте компании');
    default:
      return t('Вакансия изменилась, отклик не отправлен');
  }
}

/** Автоотклик снят без отправки (B997): причина и, если вакансия жива, путь к ручному отклику. */
function droppedFace({ reason, at }: AutoApplyDrop): Face {
  const isDead = isDeadDrop(reason);
  const closed = reason === 'vacancy_closed';
  return {
    tag: { tone: isDead ? 'idle' : 'part', label: closed ? t('вакансия закрыта') : t('не отправлен') },
    next: dropText(reason),
    event: withDate(closed ? t('закрыта') : t('автоотклик'), dotDate(at)),
    action: isDead ? null : { ...SEND_ACTION, label: t('Откликнуться'), short: t('Откликнуться') },
    yours: !isDead,
    remind: false,
    urgency: isDead ? 9.1 : 0,
    dropped: true,
    shelved: isDead,
  };
}

/** Неотправленный отклик: черновик или одобренное письмо (B723; отметка сводки B645). */
function savedFace(application: ApplicationView, marks: RowMarks): Face {
  if (marks.drop && isDeadDrop(marks.drop.reason)) return droppedFace(marks.drop);
  if (marks.vacancyClosed) {
    return {
      tag: { tone: 'idle', label: t('вакансия закрыта') },
      next: t('Вакансию сняли, отправлять некуда'),
      event: withDate(t('закрыта'), dotDate(application.updatedAt)),
      action: null,
      yours: false,
      remind: false,
      urgency: 9,
    };
  }
  const next = marks.manual ? manualFace(marks.manual) : unsentFace(application, marks);
  if (!marks.resumeOutdated) return next;
  // Вопросы и отправка ждут: сначала кандидат одобряет новое резюме.
  return { ...next, next: t('Проверьте новое резюме'), action: RESUME_ACTION, yours: true };
}

function unsentFace(application: ApplicationView, marks: RowMarks): Face {
  if (marks.drop) return droppedFace(marks.drop);
  if (application.materials.coverLetter || marks.letterApproved) return approvedFace(application);
  return {
    tag: { tone: 'part', label: t('черновик') },
    next: t('Проверьте и отправьте'),
    event: withDate(t('черновик сохранён'), dotDate(application.updatedAt)),
    action: LETTER_ACTION,
    yours: true,
    remind: false,
    urgency: 0,
  };
}

function face(
  application: ApplicationView,
  now: Date,
  failure: string | null,
  marks: RowMarks,
): Face {
  const chat = marks.chatForm ? chatFormFace(marks.chatForm) : null;
  if (chat && CHAT_FORM_STAGES.has(application.stage)) return chat;
  switch (application.stage) {
    case 'saved':
      return savedFace(application, marks);
    case 'applied':
      return appliedFace(application, failure);
    case 'responded': {
      const mine = application.whoseTurn === 'candidate';
      return {
        tag: { tone: 'ok', label: t('ответили') },
        next: mine ? t('Ответьте компании') : t('Ждём компанию'),
        event: withDate(t('ответ'), dotDate(application.stageChangedAt)),
        action: null,
        yours: mine,
        remind: false,
        urgency: mine ? 3.5 : 5,
      };
    }
    case 'interview':
      return interviewFace(application, now);
    case 'offer': {
      const until = longDate(application.offer?.respondBy);
      return {
        tag: { tone: 'ok', label: t('оффер') },
        next: until ? t('Ответить до {until}', { until }) : t('Ответьте на оффер'),
        event: withDate(t('оффер'), dotDate(application.stageChangedAt)),
        action: OFFER_ACTION,
        yours: true,
        remind: false,
        urgency: -1,
      };
    }
    default:
      return closedFace(application);
  }
}

/** Анкета из чата бывает у отправленного отклика, пока процесс идёт. */
const CHAT_FORM_STAGES: ReadonlySet<string> = new Set(['applied', 'responded', 'interview']);

/** B807: работодатель прислал анкету в чат hh.ru — строка зовёт её заполнить (o04t). */
function chatFormFace(mark: HhChatQuestionnaireMark): Face | null {
  if (mark.submittedAt || mark.total === 0) return null;
  const missing = Math.max(mark.total - mark.answered, 0);
  return {
    tag: { tone: 'part', label: t('нужна анкета') },
    next: missing > 0 ? unanswered(missing) : t('Отправьте анкету'),
    event: withDate(t('анкета в чате hh.ru'), dotDate(mark.receivedAt)),
    action: {
      kind: 'letter',
      label: t('Заполнить анкету'),
      short: t('Заполнить'),
      icon: 'edit',
      step: 'chat',
    },
    yours: true,
    remind: false,
    urgency: 1,
  };
}

/** Строка сейчас зовёт ответить на вопросы из чата. */
function asksForAnswers(application: ApplicationView, marks: RowMarks): boolean {
  if (!marks.chatForm || !CHAT_FORM_STAGES.has(application.stage)) return false;
  return chatFormFace(marks.chatForm) !== null;
}

/** Что о строке известно сверх самого отклика (сводка B680). */
export interface RowMarks {
  /** Письмо черновика одобрено: строка зовёт отправить, как экран письма. */
  readonly letterApproved?: boolean;
  /** Вакансию неотправленного отклика площадка уже сняла (B787). */
  readonly vacancyClosed?: boolean;
  /** Одобренное резюме разошлось с профилем (B955). */
  readonly resumeOutdated?: boolean;
  /** Автоотклик снят без отправки (B997). */
  readonly drop?: AutoApplyDrop;
  /** Отклик из очереди «отправить вручную» (B787). */
  readonly manual?: ManualApplyItem;
  /** B807: анкета из чата hh.ru по отклику. */
  readonly chatForm?: HhChatQuestionnaireMark;
  /** B795: переписка по отклику. */
  readonly chat?: ApplicationChatMark;
}

/** Строка таблицы «Отклики» из отклика: стадия, «что дальше», событие и действие. */
export function buildResponseRow(
  application: ApplicationView,
  now: Date = new Date(),
  marks: RowMarks = {},
): ResponseRow {
  const failure = failureReason(application);
  const vacancy = application.vacancy;
  const sentIso = application.appliedAt ?? application.createdAt;
  const company = vacancy?.company?.trim();
  const unsent = savedLabel(application);
  const own = face(application, now, failure, marks);
  return {
    id: application.id,
    role: vacancy?.title?.trim() || t('Без названия'),
    company: company || (vacancy?.companyHidden ? t('Компания скрыта') : t('Компания не указана')),
    employer: namedEmployer(company),
    // «Не отправлен» у снятого уже говорят метка и «что дальше» (B997).
    sent: own.dropped ? '—' : (unsent ?? shortDate(sentIso) ?? ''),
    date: shortDate(unsent ? unsentAt(application, marks) : sentIso),
    sentAt: parse(sentIso)?.getTime() ?? 0,
    failure,
    // B947: вопросы работодателя говорят, что делать, точнее пометки «Новое сообщение».
    newMessage:
      marks.chat?.fresh && !asksForAnswers(application, marks)
        ? (shortDate(marks.chat.newAt ?? '') ?? '')
        : null,
    ...own,
  };
}
