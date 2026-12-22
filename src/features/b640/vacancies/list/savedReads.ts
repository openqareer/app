import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { OWN_VACANCY_ID_PREFIX } from '../../../../../shared/b640OwnVacancy';
import type { ApplicationView } from '../../../applications/applicationsApi';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { CoachApiError } from '../../../coach/apiClient';
import { getVacancyRow } from '../b640Api';
import { isSaved } from '../vacancyLinks';

/** Сколько вакансий читается разом: каждый запрос читает карточку и ставит расчёт процента. */
const CONCURRENT_READS = 6;

/** Сохранённая вакансия и что с ней на площадке. */
export type SavedRead =
  | { readonly state: 'loading' }
  | { readonly state: 'ready'; readonly item: MatchedVacancyItem }
  | { readonly state: 'closed'; readonly closedAt?: string }
  | { readonly state: 'failed' };

export interface SavedVacancy {
  readonly id: string;
  readonly application: ApplicationView;
  readonly read: SavedRead;
}

type Bookmark = readonly [string, ApplicationView];

/** Сохранённые вакансии площадок; свою вакансию даёт список своих (B843). */
export function platformBookmarks(byCluster: ReadonlyMap<string, ApplicationView>): Bookmark[] {
  return [...byCluster].filter(
    ([id, application]) => isSaved(application) && !id.startsWith(OWN_VACANCY_ID_PREFIX),
  );
}

function readOf(reason: unknown): SavedRead {
  if (!(reason instanceof CoachApiError)) return { state: 'failed' };
  // Склейку разделили или объединили, и прежнего id в каталоге нет: закладка остаётся строкой (B797).
  if (reason.code === 'vacancy_not_found') return { state: 'closed' };
  if (reason.code !== 'vacancy_gone') return { state: 'failed' };
  const closedAt = reason.details.closedAt;
  return { state: 'closed', closedAt: typeof closedAt === 'string' ? closedAt : undefined };
}

/**
 * B845: каждая сохранённая читается по своему id, подборка целиком не нужна (прод: 637 вакансий по
 * 20 на пустом экране). Живые встают в таблицу, снятые — строкой «Вакансия закрыта» (B797).
 * Прочитанное остаётся: «Отменить» после снятия закладки не читает вакансию заново.
 */
export function useSavedReads(bookmarks: readonly Bookmark[]) {
  const [reads, setReads] = useState<ReadonlyMap<string, SavedRead>>(new Map());
  const asked = useRef(new Set<string>());
  const controller = useRef(new AbortController());
  const key = bookmarks.map(([id]) => id).join('|');

  useEffect(() => {
    const current = new AbortController();
    const started = asked.current;
    controller.current = current;
    return () => {
      current.abort();
      started.clear();
    };
  }, []);

  // Каждый ответ меняет `reads`, и на освободившееся место встаёт следующий запрос.
  useEffect(() => {
    const { signal } = controller.current;
    const settle = (id: string, read: SavedRead) => {
      if (!signal.aborted) setReads((known) => new Map(known).set(id, read));
    };
    let free = CONCURRENT_READS - [...asked.current].filter((id) => !reads.has(id)).length;
    for (const id of key ? key.split('|') : []) {
      if (free <= 0) break;
      if (asked.current.has(id)) continue;
      asked.current.add(id);
      free -= 1;
      getVacancyRow(id, signal).then(
        (item) => settle(id, { state: 'ready', item }),
        (reason: unknown) => settle(id, readOf(reason)),
      );
    }
  }, [key, reads]);

  const retry = useCallback(() => {
    for (const [id, read] of reads) if (read.state === 'failed') asked.current.delete(id);
    setReads((known) => new Map([...known].filter(([, read]) => read.state !== 'failed')));
  }, [reads]);

  const saved: readonly SavedVacancy[] = useMemo(
    () =>
      bookmarks.map(([id, application]) => ({
        id,
        application,
        read: reads.get(id) ?? { state: 'loading' },
      })),
    [bookmarks, reads],
  );
  return { saved, retry };
}
