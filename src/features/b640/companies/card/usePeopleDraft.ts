import { t } from '../../../../../shared/i18n/t';
import { useState } from 'react';
import type { B640CompanyPerson } from '../../../../../shared/b640Companies';
import { useToast } from '../../kit/Toast';
import { unmarkB640ContactMessageSent } from '../../messages/contactMessageApi';
import { recipientDative } from '../writeTo';
import { personRowId, type PeopleDraft } from './CompanyPeople';

/** Тост «Отменить» короче окна, в которое сервер принимает отмену. */
const UNDO_TOAST_MS = 10_000;

/** Какой черновик открыт и кому уже отметили «Отправил» в этом визите. */
export function usePeopleDraft() {
  const toast = useToast();
  const [openId, setOpenId] = useState<string | null>(null);
  const [sent, setSent] = useState<ReadonlyMap<string, string>>(new Map());

  const undo = (personId: string, messageId: string) => {
    unmarkB640ContactMessageSent(messageId).then(
      () => {
        setSent((now) => new Map([...now].filter(([id]) => id !== personId)));
        setOpenId(personId);
      },
      () => toast.show({ text: t('Отметку не удалось отменить.') }),
    );
  };

  const draft: PeopleDraft = {
    openId,
    sent,
    onSent: (personId, sentAt, message) => {
      setSent((now) => new Map(now).set(personId, sentAt));
      setOpenId(null);
      const to = recipientDative(message.name);
      toast.show({
        text: to ? t('Отмечено: письмо {to} отправлено', { to }) : t('Отмечено: письмо отправлено'),
        undo: { label: t('Отменить'), onUndo: () => undo(personId, message.id) },
        timeoutMs: UNDO_TOAST_MS,
      });
    },
    onToggle: (personId) => setOpenId((current) => (current === personId ? null : personId)),
  };
  const onWrite = (person: B640CompanyPerson) => {
    setOpenId(person.id);
    document.getElementById(personRowId(person.id))?.scrollIntoView({ block: 'center' });
  };
  return { draft, onWrite };
}
