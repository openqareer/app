import type { CabinetLanguage } from '../../../../shared/i18n/language';
import { apiFetch, readData } from '../../coach/apiClient';

export async function saveInterfaceLanguage(language: CabinetLanguage): Promise<void> {
  await readData<{ language: CabinetLanguage }>(
    await apiFetch('/api/v1/account/interface-language', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language }),
    }),
  );
}
