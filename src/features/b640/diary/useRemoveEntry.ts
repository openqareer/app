import { t } from '../../../../shared/i18n/t';
import type { CareerDiaryEntry } from '../../../../shared/careerDiaryEntries';
import { useToast } from '../kit/Toast';
import { createEntry, deleteEntry } from './diaryApi';
import type { EntriesApi } from './useEntries';

/** Удаление записи: сразу из списка, в тосте «Отменить» — запись создаётся заново. */
export function useRemoveEntry(feed: Pick<EntriesApi, 'put' | 'remove'>) {
  const toast = useToast();
  return async (entry: CareerDiaryEntry) => {
    await deleteEntry(entry.id);
    feed.remove(entry.id);
    const restore = () => {
      const { date, kind, text, goalId } = entry;
      void createEntry({ date, kind, text, goalId }).then(feed.put, () =>
        toast.show({ text: t('Запись не вернулась') }),
      );
    };
    toast.show({ text: t('Запись удалена'), undo: { label: t('Отменить'), onUndo: restore } });
  };
}
