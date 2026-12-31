import { useEffect, useRef } from 'react';
import { getCandidateCampaign } from '../../../coach/matchedVacancyApi';
import { linkedRoles } from '../../career/careerPaths';
import { roleKey } from '../../career/useRolePick';
import { buildNodePath } from '../../routes';
import { useShell } from '../../shell/ShellContext';
import type { VacancyList } from './useVacancyList';

/**
 * B1009: адрес «Вакансии по роли» пережил смену ролей (история, закладка) — роль уже не в
 * поиске, сервер отвечает отказом, и «Повторить» не поможет. Показываем подборку по ролям поиска.
 * Обычный сбой чтения фильтр не снимает: роли сверяются с кампанией.
 */
export function useStaleRoleLink({
  pool,
  resetFilters,
}: Pick<VacancyList, 'resetFilters'> & { readonly pool: { readonly failed: boolean } }): void {
  const { search, navigate } = useShell();
  const latest = useRef({ navigate, resetFilters });
  latest.current = { navigate, resetFilters };
  useEffect(() => {
    const linked = linkedRoles(search);
    if (!pool.failed || linked.length === 0) return undefined;
    const controller = new AbortController();
    getCandidateCampaign(controller.signal).then(
      (campaign) => {
        const inSearch = new Set(campaign.roles.value.map(roleKey));
        if (controller.signal.aborted || linked.every((role) => inSearch.has(roleKey(role))))
          return;
        latest.current.resetFilters();
        latest.current.navigate(buildNodePath('s07'));
      },
      // Кампания не прочиталась: остаётся обычная ошибка списка с «Повторить».
      () => undefined,
    );
    return () => controller.abort();
  }, [pool.failed, search]);
}
