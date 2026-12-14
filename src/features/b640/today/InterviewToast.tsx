import { useEffect, useState } from 'react';
import { markNotificationRead } from '../../notifications/notificationsApi';
import { Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { listB640Notifications } from './b640NotificationsApi';
import { debriefPath } from './feedModel';
import { interviewToast, type InterviewToastView } from './interviewToastModel';

/** Напоминание об интервью на «Сегодня» (макеты g24p, g24v). */
export function InterviewToast() {
  const [view, setView] = useState<InterviewToastView | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    listB640Notifications({ category: 'invitations', signal: controller.signal }).then(
      (page) => setView(interviewToast(page, new Date())),
      // Напоминание дублирует колокольчик: сбой чтения не мешает «Сегодня».
      () => undefined,
    );
    return () => controller.abort();
  }, []);
  if (!view) return null;
  const close = () => {
    setView(null);
    // Не отметилось прочитанным — уведомление останется в колокольчике и покажется снова.
    void Promise.all(view.ids.map((id) => markNotificationRead(id))).catch(() => undefined);
  };
  return (
    <aside className="iv-toast" role="status" aria-labelledby="iv-toast-title">
      <div className="iv-toast-t">
        <b id="iv-toast-title">{view.title}</b>
        {view.role ? <span>{view.role}</span> : null}
        {view.when ? <span className="num">{view.when}</span> : null}
      </div>
      <button type="button" className="iv-toast-x" aria-label="Закрыть уведомление" onClick={close}>
        <Icon name="close" />
      </button>
      <Link
        className="btn"
        to={
          view.after
            ? debriefPath(view.applicationId)
            : buildNodePath('i01', { responseId: 'next' })
        }
      >
        {view.after ? 'Разобрать' : 'Подготовиться'}
      </Link>
    </aside>
  );
}
