import { t } from '../../../../../shared/i18n/t';
import { useCallback, useEffect, useRef } from 'react';
import type { OwnVacancy } from '../../../../../shared/b640OwnVacancy';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { useToast } from '../../kit';
import { isSaved, type VacancyLinks } from '../vacancyLinks';

const FAILED = t('Не удалось изменить сохранённые. Попробуйте ещё раз.');

type OwnLinks = Pick<VacancyLinks, 'byCluster' | 'toggleOwnSaved'>;

const NO_LINKS: OwnLinks = {
  byCluster: new Map(),
  toggleOwnSaved: () => Promise.reject(new Error(FAILED)),
};

function reasonText(reason: unknown): string {
  return reason instanceof Error && reason.message ? reason.message : FAILED;
}

/** Переключить отметку; убранную из сохранённых вакансию возвращает «Отменить» в тосте (g17z). */
function useToggleWithUndo<L extends Pick<VacancyLinks, 'byCluster'>, T>(
  links: L,
  idOf: (item: T) => string,
  toggle: (links: L, item: T) => Promise<unknown>,
): (item: T) => void {
  const toast = useToast();
  const latest = useRef(links);
  useEffect(() => {
    latest.current = links;
  }, [links]);
  return useCallback(
    (item) => {
      const wasSaved = isSaved(links.byCluster.get(idOf(item)));
      const fail = (reason: unknown) => toast.show({ text: reasonText(reason) });
      toggle(links, item)
        .then(() => {
          if (!wasSaved) return;
          // Вторая отметка возвращает вакансию из архива, как первый щелчок по ☆.
          toast.show({
            text: t('Убрано из сохранённых'),
            undo: {
              label: t('Отменить'),
              onUndo: () => void toggle(latest.current, item).catch(fail),
            },
          });
        })
        .catch(fail);
    },
    [links, toast, idOf, toggle],
  );
}

const clusterIdOf = (item: MatchedVacancyItem) => item.cluster.id;
const toggleCluster = (links: VacancyLinks, item: MatchedVacancyItem) => links.toggleSaved(item.cluster);

/** ☆ в строке подборки. */
export function useSavedToggle(links: VacancyLinks): (item: MatchedVacancyItem) => void {
  return useToggleWithUndo(links, clusterIdOf, toggleCluster);
}

const ownIdOf = (item: OwnVacancy) => item.id;
const toggleOwn = (links: OwnLinks, item: OwnVacancy) => links.toggleOwnSaved(item);

/** ☆ у своей вакансии (B843). */
export function useOwnSavedToggle(links: OwnLinks | undefined): (item: OwnVacancy) => void {
  return useToggleWithUndo(links ?? NO_LINKS, ownIdOf, toggleOwn);
}
