import { t } from '../../../../../shared/i18n/t';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ApplicationChatView } from '../../../../../shared/applicationChat';
import type { HhChatQuestionnaire } from '../../../../../shared/hhChatQuestionnaire';
import { apiErrorMessage } from '../../../coach/apiClient';
import { useAsync, type AsyncState } from '../../responses/data/useAsync';
import { askChatReply, getApplicationChat } from '../data/applicationChatApi';
import { getChatQuestionnaire, saveChatAnswers } from '../data/hhChatQuestionnaireApi';
import { answersOf, chatReplyText, draftOf, type AnswerDraft } from '../model/formModel';
import { requestHhChatStep } from './hhChatPoller';

const REPLY_REFRESH_MS = 5000;

export type ChatSendMark =
  { readonly kind: 'idle' | 'busy' | 'done' } | { readonly kind: 'error'; readonly text: string };

export interface ChatQuestionnaireState {
  readonly state: AsyncState<HhChatQuestionnaire>;
  readonly reload: () => void;
  readonly draft: AnswerDraft;
  readonly setAnswer: (questionId: string, text: string) => void;
  /** Сохранить ответы: при уходе из поля. */
  readonly save: () => void;
  readonly saveError: string | null;
  readonly sent: ChatSendMark;
  /** Кнопка кандидата «Отправить анкету». */
  readonly send: () => void;
}

const SAVE_FAILED = t('Ответы не сохранились. Повторите.');
const SEND_FAILED = t('Ответы не отправились. Повторите.');
const NOT_SENT = t('Ответ не отправлен. Текст сохранён.');

/** Ответ, который несёт ответы на эту анкету: в пути или не ушёл. */
function useReply(applicationId: string, form: HhChatQuestionnaire | null, reload: () => void) {
  const [reply, setReply] = useState<ApplicationChatView['reply']>(null);
  const [delivered, setDelivered] = useState<string | null>(null);
  const settled = useRef<() => void>(reload);
  settled.current = () => {
    if (form) setDelivered(questionsKey(form));
    reload();
  };
  const apply = useCallback((view: ApplicationChatView) => setReply(view.reply), []);
  useEffect(() => {
    const controller = new AbortController();
    getApplicationChat(applicationId, controller.signal)
      .then(apply)
      .catch(() => undefined);
    return () => controller.abort();
  }, [applicationId, apply]);
  const pending = reply?.state === 'pending';
  useEffect(() => {
    if (!pending) return undefined;
    const timer = setInterval(() => {
      getApplicationChat(applicationId)
        .then((view) => {
          apply(view);
          // Ушло: сервер отмечает анкету отправленной, перечитываем её.
          if (!view.reply) settled.current();
        })
        .catch(() => undefined);
    }, REPLY_REFRESH_MS);
    return () => clearInterval(timer);
  }, [applicationId, apply, pending]);
  return { reply, apply, delivered };
}

const questionsKey = (form: HhChatQuestionnaire): string =>
  form.questions.map((question) => question.id).join();

function sendMark(
  form: HhChatQuestionnaire | null,
  reply: ApplicationChatView['reply'],
  draft: AnswerDraft,
  asked: ChatSendMark,
  delivered: string | null,
): ChatSendMark {
  // Ответ доставлен, а анкета ещё не перечитана: кнопка не оживает, чтобы не отправить дважды.
  if (form && (form.submittedAt || delivered === questionsKey(form))) return { kind: 'done' };
  const own = form && reply?.text === chatReplyText(form.questions, draft) ? reply : null;
  if (asked.kind === 'busy' || own?.state === 'pending') return { kind: 'busy' };
  if (asked.kind === 'error') return asked;
  return own?.state === 'failed' ? { kind: 'error', text: NOT_SENT } : asked;
}

/** B807: анкета из чата отклика hh.ru — загрузка, черновик ответов, отправка кандидатом. */
export function useChatQuestionnaire(applicationId: string): ChatQuestionnaireState {
  const { state, reload } = useAsync(
    useCallback(
      (signal: AbortSignal) => getChatQuestionnaire(applicationId, signal),
      [applicationId],
    ),
    t('Анкета не загрузилась.'),
  );
  const form = state.data;
  const [draft, setDraft] = useState<AnswerDraft>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [sent, setSent] = useState<ChatSendMark>({ kind: 'idle' });
  const { reply, apply, delivered } = useReply(applicationId, form, reload);
  // Сохранения идут по одному: поздний ответ сервера не затирает более свежий набор.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    if (form) setDraft(draftOf(form));
  }, [form]);

  const save = (next: AnswerDraft = draft) => {
    queue.current = queue.current
      .then(() => saveChatAnswers(applicationId, answersOf(next)))
      .then(() => setSaveError(null))
      .catch((reason: unknown) => setSaveError(apiErrorMessage(reason, SAVE_FAILED)));
  };

  const send = () => {
    if (!form) return;
    setSent({ kind: 'busy' });
    save();
    queue.current = queue.current
      .then(() => askChatReply(applicationId, chatReplyText(form.questions, draft)))
      .then((view) => {
        apply(view);
        setSent({ kind: 'idle' });
        requestHhChatStep();
      })
      .catch((reason: unknown) =>
        setSent({ kind: 'error', text: apiErrorMessage(reason, SEND_FAILED) }),
      );
  };

  return {
    state,
    reload,
    draft,
    setAnswer: (questionId, text) => setDraft((current) => ({ ...current, [questionId]: text })),
    save: () => save(),
    saveError,
    sent: sendMark(form, reply, draft, sent, delivered),
    send,
  };
}
