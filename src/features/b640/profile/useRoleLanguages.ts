import { useState } from 'react';
import type { RoleResumeLanguages } from '../../../../shared/b640RoleResumeLanguages';
import { useLoad } from '../today/useLoad';
import { loadRoleLanguages, saveRoleLanguages } from './roleResumeApi';

export interface RoleLanguagesState {
  /** `null`, пока списки не прочитаны: строку языков не показываем, чтобы не соврать. */
  readonly items: readonly RoleResumeLanguages[] | null;
  readonly save: (title: string, languages: readonly string[] | null) => Promise<void>;
}

export function useRoleLanguages(): RoleLanguagesState {
  const load = useLoad(loadRoleLanguages);
  const [saved, setSaved] = useState<readonly RoleResumeLanguages[] | null>(null);
  const loaded = load.state === 'ready' ? load.data.items : null;
  return {
    items: saved ?? loaded,
    save: async (title, languages) => setSaved((await saveRoleLanguages(title, languages)).items),
  };
}
