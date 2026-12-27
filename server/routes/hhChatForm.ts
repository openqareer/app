import type { ApplicationChat, ChatMessage } from '../../shared/applicationChat';
import { pendingChatQuestions } from '../../shared/chatQuestions';
import type {
  SqliteQuestionnaireRepository,
  StoredQuestionnaire,
} from '../candidate/sqliteQuestionnaireRepository';
import { answersToStore, hhQuestions } from '../domain/applicationQuestionnaire';

/**
 * B807, B947: анкета из чата отклика hh.ru. Её присылает приложение, а из уже сохранённой
 * переписки выводит сам сервер: так вопросы видны и у чата, который открыли без анкеты.
 */
export const HH_CHAT_KEY_PREFIX = 'hh-chat:';

export const hhChatKey = (applicationId: string): string => `${HH_CHAT_KEY_PREFIX}${applicationId}`;

/** Короче — это «спасибо», а не ответы на несколько вопросов. */
const ANSWER_MIN_CHARS = 40;
/** Время сообщения пишет hh.ru: дата из будущего анкету не открывает (запас на часы устройств). */
const CLOCK_SLACK_MS = 10 * 60 * 1000;

export type ChatFormStore = Pick<
  SqliteQuestionnaireRepository,
  'get' | 'saveQuestions' | 'saveAnswers' | 'markSubmitted'
>;

export interface ChatSource {
  get(candidateId: string, applicationId: string): ApplicationChat | null;
  chatId(candidateId: string, applicationId: string): string | null;
}

const isNewer = (later: string, earlier: string): boolean =>
  Date.parse(later) > Date.parse(earlier) && Date.parse(later) <= Date.now() + CLOCK_SLACK_MS;

/** Повторное чтение той же анкеты не теряет ответы; новый вопрос после отправки открывает её. */
export function saveChatQuestions(
  forms: ChatFormStore,
  candidateId: string,
  applicationId: string,
  input: {
    readonly texts: readonly string[];
    readonly chatUrl: string;
    readonly receivedAt: string;
  },
): void {
  const questions = hhQuestions(
    input.texts.map((text) => ({ text, required: true, kind: 'text' })),
  );
  const key = hhChatKey(applicationId);
  const known = forms.get(candidateId, key);
  const reopen = Boolean(known?.submittedAt) && isNewer(input.receivedAt, known!.readAt);
  forms.saveQuestions(candidateId, key, {
    questions,
    formUrl: input.chatUrl,
    readAt: input.receivedAt,
    reopen,
  });
  forms.saveAnswers(
    candidateId,
    key,
    // Тот же вопрос, присланный снова, сохраняет прежний ответ: ответы привязаны к тексту вопроса.
    answersToStore(questions, known?.answers ?? []),
  );
}

/** Кандидат ответил после вопросов — из кабинета или прямо на hh.ru. */
function isAnswered(messages: readonly ChatMessage[], form: StoredQuestionnaire): boolean {
  const min = form.questions.length > 1 ? ANSWER_MIN_CHARS : 1;
  return messages.some(
    (message) =>
      message.from === 'candidate' &&
      message.text.length >= min &&
      Date.parse(message.sentAt) > Date.parse(form.readAt),
  );
}

export function syncChatForm(
  chats: ChatSource,
  forms: ChatFormStore,
  candidateId: string,
  applicationId: string,
): void {
  const chat = chats.get(candidateId, applicationId);
  if (!chat) return;
  const key = hhChatKey(applicationId);
  const known = forms.get(candidateId, key);
  if (known && !known.submittedAt && isAnswered(chat.messages, known)) {
    forms.markSubmitted(candidateId, key, new Date().toISOString());
  }
  const pending = chat.closed ? null : pendingChatQuestions(chat.messages);
  const chatId = chats.chatId(candidateId, applicationId);
  if (!pending || !chatId || (known && !isNewer(pending.receivedAt, known.readAt))) return;
  saveChatQuestions(forms, candidateId, applicationId, {
    texts: pending.questions,
    chatUrl: `https://hh.ru/chat/${chatId}`,
    receivedAt: pending.receivedAt,
  });
}
