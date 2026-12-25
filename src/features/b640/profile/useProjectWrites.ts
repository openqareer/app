import { t } from '../../../../shared/i18n/t';
import { useState } from 'react';
import { apiErrorMessage } from '../../coach/apiClient';
import { saveResumeStudioDraft } from '../../resume/resumeApi';
import type { ResumeDraft, ResumeProjectInput } from '../../resume/resumeTypes';
import { useToast } from '../kit';
import { freshDraft } from './ExperienceEditScreen';
import { PROFILE_CHANGED } from './profileChanged';
import {
  addProject,
  applyProject,
  removeProject,
  restoreProject,
  type ProjectForm,
} from './projectForm';

async function write(next: ResumeDraft): Promise<void> {
  await saveResumeStudioDraft(next);
  window.dispatchEvent(new Event(PROFILE_CHANGED));
}

/** Ключ записи в том виде, в каком сервер узнаёт добавленное руками. */
const newId = (): string => `project-${crypto.randomUUID().slice(0, 8)}`;

function useUndo() {
  const toast = useToast();
  return (text: string, back: (draft: ResumeDraft) => ResumeDraft) => {
    const onUndo = async () => {
      try {
        await write(back(await freshDraft()));
        toast.show({ text: t('Правка отменена') });
      } catch {
        toast.show({ text: t('Не удалось отменить правку') });
      }
    };
    toast.show({ text, undo: { label: t('Отменить'), onUndo: () => void onUndo() } });
  };
}

type Fail = (reason: unknown) => void;

/** Одна запись за раз; после удачной форма закрывается. */
function useRun(onDone: () => void) {
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);

  async function run(fail: Fail, action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setSaveError(null);
    setRemoveError(null);
    try {
      await action();
      onDone();
    } catch (reason) {
      fail(reason);
      setBusy(false);
    }
  }

  return { busy, saveError, removeError, setSaveError, setRemoveError, run };
}

/** Сохранение, добавление и удаление проекта; `entry === null` — новый. */
export function useProjectWrites(entry: ResumeProjectInput | null, onDone: () => void) {
  const offerUndo = useUndo();
  const { busy, saveError, removeError, setSaveError, setRemoveError, run } = useRun(onDone);

  const save = (form: ProjectForm) =>
    run(
      () => setSaveError(t('Проект не сохранился.')),
      async () => {
        const draft = await freshDraft();
        if (!entry) {
          const id = newId();
          await write(addProject(draft, id, form));
          offerUndo(t('Проект добавлен'), (latest) => removeProject(latest, id));
          return;
        }
        const before = draft.projects?.find((item) => item.id === entry.id);
        if (!before) throw new Error('profile_entry_missing');
        await write(applyProject(draft, entry.id, form));
        offerUndo(t('Сохранено'), (latest) => restoreProject(latest, before, 0));
      },
    );

  const remove = () =>
    run(
      (reason) =>
        setRemoveError(apiErrorMessage(reason, t('Не удалось удалить. Нажмите ещё раз.'))),
      async () => {
        if (!entry) return;
        const draft = await freshDraft();
        const list = draft.projects ?? [];
        const index = list.findIndex((item) => item.id === entry.id);
        const before = list[index];
        await write(removeProject(draft, entry.id));
        if (before) {
          offerUndo(t('Проект удалён'), (latest) => restoreProject(latest, before, index));
        }
      },
    );

  return { busy, saveError, removeError, save, remove };
}
