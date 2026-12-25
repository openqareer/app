import { t } from '../../../../shared/i18n/t';
import { useEffect, useState } from 'react';
import { markNotificationRead } from '../../notifications/notificationsApi';
import { Icon, Link } from '../kit';
import { listB640Notifications, type B640NotificationPage } from './b640NotificationsApi';
import { debriefPath, prepPath } from './feedModel';
import { interviewToast } from './interviewToastModel';
import { usePhone } from './usePhone';

/** Напоминание об интервью на «Сегодня» (макеты g24p, g24v). */
export function InterviewToast({ shown }: { readonly shown?: ReadonlySet<string> }) {
  const [page, setPage] = useState<B640NotificationPage | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    listB640Notifications({ category: 'invitations', signal: controller.signal }).then(
      setPage,
      // Напоминание дублирует колокольчик: сбой чтения не мешает «Сегодня».
      () => undefined,
    );
    return () => controller.abort();
  }, []);
  const view = page ? interviewToast(page, new Date(), shown) : null;
  if (!view) return null;
  const close = () => {
    setPage(null);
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
      <button
        type="button"
        className="iv-toast-x"
        aria-label={t('Закрыть уведомление')}
        onClick={close}
      >
        <Icon name="close" />
      </button>
      <Link className="btn" to={(view.after ? debriefPath : prepPath)(view.applicationId)}>
        {view.after ? t('Разобрать') : t('Подготовиться')}
      </Link>
    </aside>
  );
}

/**
 * Всплывающее от 768 px: ставится, когда состав экрана уже известен, и молчит об интервью,
 * карточка которого стоит на экране, — иначе закрывало бы её крестик.
 * На телефоне напоминание стоит в потоке над «Сегодня» (см. `index.tsx`).
 */
export function FloatingInterviewToast({ shown }: { readonly shown?: ReadonlySet<string> }) {
  return usePhone() ? null : <InterviewToast shown={shown} />;
}
