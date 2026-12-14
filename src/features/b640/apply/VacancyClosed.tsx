import { useEffect, useState } from 'react';
import { getSavedVacancyStates } from '../../vacancies/savedVacancyStatesApi';
import { ClosedNotice } from '../vacancies/card/desktop/parts';
import { useNarrowScreen } from '../career/useNarrowScreen';
import { useScreenChrome } from '../shell/ShellContext';
import type { ApplyTarget } from './model/applyModel';
import '../vacancies/card/desktop/desktop.css';
import '../vacancies/card/desktop/desktop-390.css';

export interface Closed {
  readonly closedAt?: string;
}

/**
 * Неотправленный отклик по снятой вакансии. Сверка та же, что у «Откликов»: она нужна и там,
 * где экран не читает вакансию по id (площадка взята из кэша подборки). Не ответила — экран
 * работает как раньше.
 */
export function useClosedTarget(target: ApplyTarget | null): Closed | null {
  const [found, setFound] = useState<Closed & { readonly vacancyId: string }>();
  const stage = target?.application?.stage;
  const vacancyId = !stage || stage === 'saved' ? (target?.vacancyId ?? '') : '';
  const url = target?.application?.vacancy?.url;
  useEffect(() => {
    if (!vacancyId) return undefined;
    const controller = new AbortController();
    getSavedVacancyStates([{ clusterId: vacancyId, ...(url ? { url } : {}) }], controller.signal)
      .then((states) => {
        const state = states[vacancyId];
        if (!controller.signal.aborted && state?.closed) {
          setFound({ vacancyId, closedAt: state.closedAt });
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [vacancyId, url]);
  return found && found.vacancyId === vacancyId ? found : null;
}

/** Вместо письма, анкеты и отправки: по снятой вакансии откликаться некуда. */
export function VacancyClosed({ title, closedAt }: Closed & { readonly title?: string }) {
  useScreenChrome(title ? { crumb: title } : {});
  const phone = useNarrowScreen();
  return (
    <div className="page vc2" data-b640-node="o02" data-b640-section="apply">
      <ClosedNotice closedAt={closedAt} phone={phone} heading />
    </div>
  );
}
