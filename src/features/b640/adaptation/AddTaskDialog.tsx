import { t } from '../../../../shared/i18n/t';
import { useState } from 'react';
import type { CareerDiaryNewAdaptationTask } from '../../diary/careerDiaryPlanning';
import { Button } from '../kit/Button';
import { Dialog } from '../kit/Dialog';
import { StatusLine } from '../kit/ResultLine';
import { stageForDate } from './adaptationModel';
import { Field } from './StartPlan';
import './addTaskDialog.css';

interface Props {
  readonly open: boolean;
  readonly startDate: string;
  readonly onClose: () => void;
  readonly onAdd: (task: CareerDiaryNewAdaptationTask) => Promise<void>;
}

/** Поля окна и отправка; этап задачи берётся из её срока. */
function useTaskForm({ startDate, onClose, onAdd }: Omit<Props, 'open'>) {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [errors, setErrors] = useState<{ title?: string; dueDate?: string }>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function add() {
    const found = {
      ...(title.trim() ? {} : { title: t('Напишите задачу') }),
      ...(dueDate ? {} : { dueDate: t('Укажите срок') }),
    };
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    setFailed(false);
    try {
      await onAdd({
        title: title.trim(),
        dueDate,
        stage: stageForDate(startDate, dueDate),
        category: 'delivery',
      });
      setTitle('');
      setDueDate('');
      onClose();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return { title, setTitle, dueDate, setDueDate, errors, busy, failed, add };
}

/** «Добавить задачу» в план. */
export function AddTaskDialog({ open, startDate, onClose, onAdd }: Props) {
  const form = useTaskForm({ startDate, onClose, onAdd });
  const { title, setTitle, dueDate, setDueDate, errors, busy, failed, add } = form;
  const footer = (
    <>
      <Button variant="primary" icon="plus" busy={busy} onClick={() => void add()}>
        {t('Добавить')}
      </Button>
      <Button onClick={onClose}>{t('Отмена')}</Button>
    </>
  );
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('Новая задача')}
      className="at-dialog"
      footer={footer}
    >
      <Field
        id="at-title"

        label={t('Задача')}
        value={title}
        placeholder={t('Например: встреча с командой эксплуатации')}
        error={errors.title}
        onChange={setTitle}
      />
      <Field
        id="at-due"

        label={t('Срок')}
        type="date"
        value={dueDate}
        error={errors.dueDate}
        onChange={setDueDate}
      />
      {failed ? <StatusLine state="err" text={t('Задача не добавилась, попробуйте ещё раз')} /> : null}
    </Dialog>
  );
}
