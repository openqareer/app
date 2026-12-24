import type { ChatMessage } from './applicationChat';
import { HH_CHAT_QUESTION_MAX_LENGTH } from './hhChatQuestionnaire';

/**
 * B807, B947: вопросы работодателя из переписки. Одно правило для приложения и сервера.
 */
const QUESTIONS_MAX = 40;
/** Сводка робота hh.ru после опроса: в ней вопросы уже отвечены. */
const ROBOT_SUMMARY = /спасибо за ответы/iu;

/** Строки и предложения с «?»; нумерация и маркеры списка снимаются. */
export function questionsOf(text: string): readonly string[] {
  const lines = text
    .split(/\r?\n/u)
    .map((line) => line.replace(/^\s*(?:\d{1,2}[.)]|[-•*–])\s*/u, ''))
    // Новое предложение — только с заглавной: «руб. на руки» не разрывается.
    .flatMap((line) => line.split(/(?<=[.!?…])\s+(?=\p{Lu})/u))
    .map((line) => line.trim())
    .filter((line) => line.endsWith('?') && line.length > 3);
  return [...new Set(lines)]
    .slice(0, QUESTIONS_MAX)
    .map((line) => line.slice(0, HH_CHAT_QUESTION_MAX_LENGTH));
}

export interface PendingChatQuestions {
  /** Когда пришло последнее сообщение с вопросом. */
  readonly receivedAt: string;
  readonly questions: readonly string[];
}

/** Вопросы работодателя после последней реплики кандидата; `null` — отвечать не на что. */
export function pendingChatQuestions(
  messages: readonly ChatMessage[],
): PendingChatQuestions | null {
  const answered = messages.map((message) => message.from).lastIndexOf('candidate');
  const asked = messages
    .slice(answered + 1)
    .filter((message) => !ROBOT_SUMMARY.test(message.text))
    .map((message) => ({ sentAt: message.sentAt, questions: questionsOf(message.text) }))
    .filter((message) => message.questions.length > 0);
  const last = asked.at(-1);
  if (!last) return null;
  const questions = [...new Set(asked.flatMap((message) => message.questions))];
  return { receivedAt: last.sentAt, questions: questions.slice(0, QUESTIONS_MAX) };
}
