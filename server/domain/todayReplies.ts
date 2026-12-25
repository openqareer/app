import type { ChatMessage } from '../../shared/applicationChat';
import type { TodayReplyKind } from '../../shared/todayReply';
import { pendingChatQuestions } from '../../shared/chatQuestions';
import { SILENT_DAYS } from '../../shared/silentResponses';
import type { ApplicationView } from './applicationDerivedFields';

/**
 * B942: компания пригласила, спросила или написала — это дело кандидата, пока он не ответил.
 * `whoseTurn` этого не знает: по этапу «ответили» ход считается за компанией.
 */
export interface EmployerChat {
  readonly applicationId: string;
  readonly messages: readonly ChatMessage[];
  /** Площадка говорит о непрочитанном, а саму переписку ещё не читали. */
  readonly unreadAt: string | null;
}

export interface EmployerReply {
  readonly application: ApplicationView;
  readonly kind: TodayReplyKind;
  readonly at: string;
}

/** Отказ и архив делом не становятся; оффер стоит своей карточкой, но писать по нему могут. */
const OPEN_STAGES: ReadonlySet<string> = new Set(['applied', 'responded', 'interview', 'offer']);
/** Сводка робота hh.ru после опроса — отвечать на неё не на что. */
const ROBOT_SUMMARY = /спасибо за ответы/iu;
const DAY_MS = 86_400_000;

/** Отказ словами: этап ещё не переведён, но отвечать тут не делом. */
const REFUSAL =
  /(выбрали|предпочли|остановились на) (друг|ином)|друг(ого|их) кандидат|не готовы (пригласить|сделать (вам )?(предложение|оффер)|продолжить)|(вынуждены|решили) (вам )?отказать|other candidates|(not|won't) (be )?(moving|proceeding)|decided not to (move|proceed)/iu;

const isRefused = (chat: EmployerChat) =>
  REFUSAL.test(
    [...chat.messages].reverse().find((message) => message.from === 'employer')?.text ?? '',
  );

/** Первое свежее из: вопрос, непрочитанное, последнее слово компании. */
function fromChat(chat: EmployerChat, since: number): Pick<EmployerReply, 'kind' | 'at'> | null {
  const question = pendingChatQuestions(chat.messages);
  const last = chat.messages.at(-1);
  const repliedSince = (at: string) => last?.from === 'candidate' && last.sentAt >= at;
  const waiting = last?.from === 'employer' && !ROBOT_SUMMARY.test(last.text) ? last.sentAt : null;
  const found = [
    question && ({ kind: 'question', at: question.receivedAt } as const),
    chat.unreadAt && !repliedSince(chat.unreadAt)
      ? ({ kind: 'message', at: chat.unreadAt } as const)
      : null,
    waiting ? ({ kind: 'message', at: waiting } as const) : null,
  ];
  return found.find((item) => item && Date.parse(item.at) >= since) || null;
}

/** Переписка, где кандидат уже ответил компании, или свежее его слово после смены этапа. */
function isAnswered(chat: EmployerChat | undefined, stageChangedAt: string): boolean {
  const last = chat?.messages.at(-1);
  if (last?.from !== 'candidate') return false;
  // Одно сопроводительное письмо — не ответ: приглашение могло прийти после него без сообщения.
  return (
    last.sentAt >= stageChangedAt || chat!.messages.some((message) => message.from === 'employer')
  );
}

/**
 * Напоминание, срок которого вышел уже после приглашения или назначен самим кандидатом: дело ведёт
 * оно. Старый срок отклика, вернувшегося из архива, приглашению не мешает.
 */
function remindsNow({ followUp, followUpDueAt, stageChangedAt }: ApplicationView): boolean {
  if (!followUp || !['due', 'overdue', 'stale'].includes(followUp.urgency)) return false;
  return Boolean(followUpDueAt) || (followUp.dueAt ?? '') >= stageChangedAt;
}

/** Этап сам говорит о приглашении, пока после него нет ни ответа кандидата, ни назначенной встречи. */
function fromStage(
  application: ApplicationView,
  chat: EmployerChat | undefined,
): Pick<EmployerReply, 'kind' | 'at'> | null {
  const { stage, stageChangedAt } = application;
  const invited =
    stage === 'responded' ||
    (stage === 'interview' && (application.interviewScheduledAt ?? []).length === 0);
  if (!invited || isAnswered(chat, stageChangedAt) || remindsNow(application)) return null;
  return { kind: stage === 'interview' ? 'interview' : 'responded', at: stageChangedAt };
}

/** Свежие ответы компаний, новые первыми. Старше двух недель делом не держим. */
export function employerReplies(
  applications: readonly ApplicationView[],
  chats: readonly EmployerChat[],
  now: string,
): readonly EmployerReply[] {
  const byApplication = new Map(chats.map((chat) => [chat.applicationId, chat]));
  const since = Date.parse(now) - SILENT_DAYS * DAY_MS;
  return applications
    .filter((application) => OPEN_STAGES.has(application.stage))
    .flatMap((application) => {
      const chat = byApplication.get(application.id);
      if (chat && isRefused(chat)) return [];
      const reply = (chat && fromChat(chat, since)) || fromStage(application, chat);
      return reply && Date.parse(reply.at) >= since ? [{ application, ...reply }] : [];
    })
    .sort((left, right) => right.at.localeCompare(left.at));
}
