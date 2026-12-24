import { useEffect, useState } from 'react';
import { clockTime, dayMonth } from '../../../../shared/i18n/dates';
import { t } from '../../../../shared/i18n/t';
import type { SentAutoReply } from '../../../../shared/applicationChat';
import { Icon } from '../kit';
import { getApplicationChat } from './data/applicationChatApi';

/** B947: ответы, отправленные по поручению; `null` — ещё читаем. */
export function useSentReplies(applicationId: string): readonly SentAutoReply[] | null {
  const [sent, setSent] = useState<readonly SentAutoReply[] | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const done = (next: readonly SentAutoReply[]) => {
      if (!controller.signal.aborted) setSent(next);
    };
    getApplicationChat(applicationId, controller.signal)
      .then((view) => done(view?.autoReplies ?? []))
      .catch(() => done([]));
    return () => controller.abort();
  }, [applicationId]);
  return sent;
}

/** Макет B947 «a»: вопрос, отправленный ответ и когда он ушёл. */
export function SentReplies({ replies }: { readonly replies: readonly SentAutoReply[] }) {
  return (
    <div className="col">
      <section className="lead" aria-labelledby="tt-title">
        <h2 className="lead-title is-long" id="tt-title">
          {t('Ответ отправлен')}
        </h2>
        <ul>
          {replies.map((reply, index) => {
            const at = new Date(reply.sentAt);
            return (
              <li className="qa" key={`${reply.sentAt}-${index}`}>
                <div className="qa-q">
                  <span>{reply.question}</span>
                </div>
                <p className="qa-a">{reply.answer}</p>
                <div className="qa-meta">
                  <Icon name="checkc" />
                  <span className="num">
                    {t('Отправлено {date}, {time}', { date: dayMonth(at), time: clockTime(at) })}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
