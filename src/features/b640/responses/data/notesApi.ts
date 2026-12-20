import { t } from '../../../../../shared/i18n/t';
import { useCallback, useMemo } from 'react';
import type { ApplicationNote } from '../../../../../shared/applicationNote';
import { apiFetch, readDataArray, readDataObject } from '../../../coach/apiClient';
import { useAsync } from './useAsync';

const BASE = '/api/v1/candidate/b640';

async function loadNotes(signal: AbortSignal): Promise<readonly ApplicationNote[]> {
  const response = await apiFetch(`${BASE}/application-notes`, { signal });
  return readDataArray<ApplicationNote>(response);
}

async function send(path: string, method: 'POST' | 'PATCH', body: string): Promise<ApplicationNote> {
  const response = await apiFetch(`${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body }),
  });
  return readDataObject<ApplicationNote>(response);
}

export interface ApplicationNotes {
  /** `null`, пока список не пришёл. */
  readonly items: readonly ApplicationNote[] | null;
  readonly error: string | null;
  /** Свежая заметка каждого отклика: строка таблицы. */
  readonly latest: ReadonlyMap<string, string>;
  readonly reload: () => void;
  readonly add: (applicationId: string, body: string) => Promise<void>;
  readonly update: (noteId: string, body: string) => Promise<void>;
  readonly remove: (noteId: string) => Promise<void>;
}

/** B851: заметки всех откликов (g20n). Список идёт новыми сверху. */
export function useApplicationNotes(): ApplicationNotes {
  const { state, reload, setData } = useAsync(loadNotes, t('Заметки не загрузились.'));
  const items = state.data ?? null;
  const latest = useMemo(() => {
    const map = new Map<string, string>();
    for (const note of items ?? [])
      if (!map.has(note.applicationId)) map.set(note.applicationId, note.body);
    return map;
  }, [items]);
  const add = useCallback(
    async (applicationId: string, body: string) => {
      const note = await send(`/applications/${encodeURIComponent(applicationId)}/notes`, 'POST', body);
      setData((list) => [note, ...list]);
    },
    [setData],
  );
  const update = useCallback(
    async (noteId: string, body: string) => {
      const note = await send(`/application-notes/${encodeURIComponent(noteId)}`, 'PATCH', body);
      setData((list) => list.map((item) => (item.id === note.id ? note : item)));
    },
    [setData],
  );
  const remove = useCallback(
    async (noteId: string) => {
      await apiFetch(`${BASE}/application-notes/${encodeURIComponent(noteId)}`, {
        method: 'DELETE',
      });
      setData((list) => list.filter((item) => item.id !== noteId));
    },
    [setData],
  );
  return {
    items,
    error: state.status === 'error' ? state.error : null,
    latest,
    reload,
    add,
    update,
    remove,
  };
}
