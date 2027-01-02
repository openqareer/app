import { t } from '../../../../shared/i18n/t';
import { useEffect, useRef, useState } from 'react';
import type { CampaignMetaView } from '../../coach/matchedVacancyApi';
import { buildNodePath } from '../routes';
import { useShell } from '../shell/ShellContext';
import { saveSearchRoles } from './careerApi';
import { pickFailureOf, type PickFailure } from './rolePickFailure';
import type { RoleRow } from './rolesModel';

export type PickState = 'idle' | 'busy' | 'error';

export interface RolePick {
  readonly picked: ReadonlySet<string>;
  readonly selected: readonly string[];
  readonly state: PickState;
  /** Почему роли не сохранились (при `state === 'error'`) и что делать. */
  readonly failure: PickFailure | null;
  readonly toggle: (title: string) => void;
  /** Сохранить отмеченные роли поиска и перейти к вакансиям. */
  readonly search: () => Promise<void>;
  /** Роль, которая останется на тарифе с одной ролью; `chosen` — её отметил человек. */
  readonly single: { readonly title: string; readonly chosen: boolean };
  /** Искать только по ней: прежние роли уходят из поиска. */
  readonly searchSingle: () => Promise<void>;
}

export const roleKey = (title: string): string => title.trim().toLocaleLowerCase('ru');

/** Название главной кнопки: одна роль — по имени, несколько — числом. */
export function searchButtonLabel(selected: readonly string[]): string {
  if (selected.length === 1) return t('Искать в роли {role}', { role: selected[0] ?? '' });
  return selected.length > 1
    ? t('Искать в {count} ролях', { count: selected.length })
    : t('Искать');
}

/** Запись ролей поиска и переход к вакансиям; отказ остаётся на экране. */
function useSaveRoles() {
  const { navigate } = useShell();
  const [state, setState] = useState<PickState>('idle');
  const [failure, setFailure] = useState<PickFailure | null>(null);
  const save = async (titles: readonly string[], removed: readonly string[]) => {
    setState('busy');
    setFailure(null);
    try {
      await saveSearchRoles(titles, removed);
      navigate(buildNodePath('s07'));
    } catch (error) {
      setFailure(pickFailureOf(error));
      setState('error');
    }
  };
  return { state, failure, save };
}

/** Отметки ролей поиска (S9c, S10): одна запись кампании, затем «Вакансии». */
export function useRolePick(
  rows: readonly RoleRow[],
  initial: readonly string[],
  campaign: CampaignMetaView,
  /** Тариф с одной ролью: новая встаёт вместо прежних, даже тех, чьих названий нет среди строк. */
  replaceAll = false,
): RolePick {
  const { state, failure, save } = useSaveRoles();
  const [picked, setPicked] = useState<ReadonlySet<string>>(() => new Set(initial.map(roleKey)));
  const [lastPicked, setLastPicked] = useState<string | null>(null);
  const selected = rows.filter((row) => picked.has(roleKey(row.title))).map((row) => row.title);

  // Роль поиска появилась после перечтения («Назвать свою роль»): она отмечена, не потеряна.
  const seen = useRef(new Set(initial.map(roleKey)));
  const initialKey = initial.map(roleKey).join('\n');
  useEffect(() => {
    const fresh = initialKey.split('\n').filter((title) => title && !seen.current.has(title));
    if (fresh.length === 0) return;
    fresh.forEach((title) => seen.current.add(title));
    setPicked((current) => new Set([...current, ...fresh]));
  }, [initialKey]);

  const toggle = (title: string) => {
    setLastPicked(picked.has(roleKey(title)) ? null : title);
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(roleKey(title))) next.delete(roleKey(title));
      else next.add(roleKey(title));
      return next;
    });
  };

  const search = () => {
    // Роли кампании, которых нет среди строк выбора, остаются как были.
    const shown = new Set(rows.map((row) => roleKey(row.title)));
    const stays = (title: string) => !replaceAll && !shown.has(roleKey(title));
    const kept = campaign.roles.value.filter(stays);
    const removed = campaign.roles.value.filter(
      (title) => !stays(title) && !picked.has(roleKey(title)),
    );
    return save([...selected, ...kept], removed);
  };

  const single = { title: lastPicked ?? selected[0] ?? '', chosen: lastPicked !== null };
  const searchSingle = () => {
    const others = campaign.roles.value.filter((title) => roleKey(title) !== roleKey(single.title));
    return save([single.title], others);
  };

  return { picked, selected, state, failure, toggle, search, single, searchSingle };
}
